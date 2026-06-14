import { auth } from "@clerk/nextjs/server";
import OpenAI from "openai";
import { playgroundChatSchema } from "@/lib/validations/playground";
import { GATEWAY_HEADERS } from "@/lib/playground-gateway";

// Clerk server auth + streaming need the Node.js runtime (not Edge).
export const runtime = "nodejs";

function gatewayBaseUrl(): string {
  const url = process.env.BACKEND_URL;
  if (!url) {
    throw new Error(
      "BACKEND_URL is not set. Add it to .env.local (e.g. BACKEND_URL=http://localhost:5000).",
    );
  }
  // The OpenAI SDK appends "/chat/completions" to baseURL, and the gateway
  // mounts the proxy under "/openai/v1". Trim any trailing slash first.
  return `${url.replace(/\/$/, "")}/openai/v1`;
}

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// GATEWAY_HEADERS imported from @/lib/playground-gateway

function pickGatewayHeaders(src: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of GATEWAY_HEADERS) {
    const val = src.get(name);
    if (val !== null) out[name] = val;
  }
  return out;
}

// Stream format: newline-delimited JSON (NDJSON).
// Each line is one of:
//   {"t":"d","c":"<content delta>"}                                  — text delta
//   {"t":"tc","calls":[{id,name,arguments}]}                         — tool calls (omitted when none)
//   {"t":"u","p":<prompt>,"c":<completion>,"ca"?,"r"?,"cost"?}      — final usage
//     ca   = cached prompt tokens (omitted when 0)
//     r    = reasoning/thinking tokens (omitted when 0)
//     cost = cost_usd from gateway (omitted when not available, e.g. streaming chat)
type DeltaLine = { t: "d"; c: string };
type ToolCallLine = { t: "tc"; calls: { id: string; name: string; arguments: string }[] };
type UsageLine = { t: "u"; p: number; c: number; ca?: number; r?: number; cost?: number | null; fr?: string; routing?: RoutingInfo };
export type PlaygroundStreamLine = DeltaLine | ToolCallLine | UsageLine;

// Routing decision the gateway surfaces for `model: "auto"` requests. Snake_case
// mirrors the gateway's response fields (top-level `routing` on non-stream JSON;
// inside the `gateway_metadata` SSE event on streams). Absent for concrete models.
export type RoutingInfo = {
  requested_model: string;
  resolved_provider: string;
  resolved_model: string;
  goal?: string;
  reason?: string;
};

// Non-streaming response shape.
export type PlaygroundNonStreamResponse = {
  content: string;
  toolCalls?: { id: string; name: string; arguments: string }[];
  finishReason?: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    cachedTokens?: number;
    reasoningTokens?: number;
    costUsd?: number | null;
  };
  routing?: RoutingInfo;
};

// Parse raw SSE bytes (from a tee'd response body) looking for a
// gateway_metadata event and return its cost_usd + routing decision (both
// optional — cost is null when absent, routing only present for model: "auto").
function extractGatewayMeta(rawSse: string): { cost: number | null; routing?: RoutingInfo } {
  for (const block of rawSse.split("\n\n")) {
    let eventName: string | null = null;
    let dataLine = "";
    for (const line of block.split("\n")) {
      const trimmed = line.replace(/\r$/, "");
      if (trimmed.startsWith("event:")) {
        eventName = trimmed.slice(6).replace(/^ /, "");
      } else if (trimmed.startsWith("data:")) {
        dataLine = trimmed.slice(5).replace(/^ /, "");
      }
    }
    if (eventName === "gateway_metadata" && dataLine) {
      try {
        const meta = JSON.parse(dataLine) as { cost_usd?: number | null; routing?: RoutingInfo };
        return {
          cost: typeof meta.cost_usd === "number" ? meta.cost_usd : null,
          ...(meta.routing && { routing: meta.routing }),
        };
      } catch { /* malformed event — skip */ }
    }
  }
  return { cost: null };
}

export async function POST(req: Request): Promise<Response> {
  // Validate input before doing anything else.
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }
  const parsed = playgroundChatSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid request.", 400);
  }
  const {
    model,
    system,
    messages,
    temperature,
    maxTokens,
    topP,
    fallback,
    retry,
    timeout: timeoutCfg,
    stream: streamMode = true,
    providerOptions,
    metadata,
    responseFormat,
    tools,
    tool_choice,
    routing,
  } = parsed.data;

  const { userId, orgId, getToken } = await auth();
  if (!userId || !orgId) return jsonError("Unauthorized.", 401);
  const bearerToken = await getToken();
  if (!bearerToken) return jsonError("No active session.", 401);

  const client = new OpenAI({ apiKey: bearerToken, baseURL: gatewayBaseUrl() });

  // Build the full message list: optional system message followed by the
  // conversation history (all prior turns + the new user message).
  const openaiMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] =
    [];
  if (system && system.trim().length > 0) {
    openaiMessages.push({ role: "system", content: system });
  }
  for (const m of messages) {
    if (m.role === "user") {
      // content is a string or an OpenAI content-part array (text + image_url);
      // the SDK serializes both, and the gateway forwards/translates images.
      openaiMessages.push({
        role: "user",
        content: m.content,
      } as OpenAI.Chat.Completions.ChatCompletionUserMessageParam);
    } else if (m.role === "tool") {
      openaiMessages.push({
        role: "tool",
        tool_call_id: m.tool_call_id,
        content: m.content,
      } as OpenAI.Chat.Completions.ChatCompletionToolMessageParam);
    } else {
      // assistant — may include tool_calls
      openaiMessages.push({
        role: "assistant",
        content: m.content ?? null,
        ...(m.tool_calls && m.tool_calls.length > 0 && { tool_calls: m.tool_calls }),
      } as OpenAI.Chat.Completions.ChatCompletionAssistantMessageParam);
    }
  }

  const sharedParams = {
    model,
    messages: openaiMessages,
    ...(temperature !== undefined && { temperature }),
    ...(maxTokens !== undefined && { max_tokens: maxTokens }),
    ...(topP !== undefined && { top_p: topP }),
    ...(fallback !== undefined && { fallback }),
    ...(retry !== undefined && { retry }),
    ...(timeoutCfg !== undefined && { timeout: timeoutCfg }),
    ...(providerOptions !== undefined && { provider_options: providerOptions }),
    ...(metadata !== undefined && { metadata }),
    ...(responseFormat !== undefined && { response_format: responseFormat }),
    ...(tools !== undefined && tools.length > 0 && { tools }),
    ...(tool_choice !== undefined && { tool_choice }),
    ...(routing !== undefined && { routing }),
  };

  // ── Non-streaming path ───────────────────────────────────────────────────
  if (!streamMode) {
    let completion: OpenAI.Chat.Completions.ChatCompletion;
    let gwHeaders: Record<string, string> = {};
    try {
      const { data, response: rawRes } = await client.chat.completions.create(
        { ...sharedParams, stream: false } as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
        { signal: req.signal },
      ).withResponse();
      completion = data;
      gwHeaders = pickGatewayHeaders(rawRes.headers);
    } catch (err) {
      if (err instanceof OpenAI.APIError) {
        return jsonError(err.message, err.status ?? 502);
      }
      return jsonError(
        err instanceof Error ? err.message : "Gateway request failed.",
        502,
      );
    }
    const msg = completion.choices[0]?.message;
    const content = msg?.content ?? "";
    const finishReason = completion.choices[0]?.finish_reason ?? undefined;
    const rawToolCalls = msg?.tool_calls as
      | { id: string; type: string; function: { name: string; arguments: string } }[]
      | undefined;
    const toolCalls = rawToolCalls
      ?.filter((tc) => tc.type === "function")
      .map((tc) => ({ id: tc.id, name: tc.function.name, arguments: tc.function.arguments }));
    const u = completion.usage;
    const cachedTokens = u?.prompt_tokens_details?.cached_tokens ?? 0;
    const reasoningTokens = u?.completion_tokens_details?.reasoning_tokens ?? 0;
    // The gateway injects cost_usd into usage; the SDK type doesn't include it.
    const rawUsage = u as Record<string, unknown> | null | undefined;
    const costUsd: number | null =
      typeof rawUsage?.cost_usd === "number" ? (rawUsage.cost_usd as number) : null;
    // The gateway injects a top-level `routing` field for model: "auto"; the SDK
    // type doesn't include it, so read it defensively (same pattern as cost_usd).
    const rawCompletion = completion as unknown as Record<string, unknown>;
    const routingInfo =
      rawCompletion.routing && typeof rawCompletion.routing === "object"
        ? (rawCompletion.routing as RoutingInfo)
        : undefined;
    const responseBody: PlaygroundNonStreamResponse = {
      content,
      ...(toolCalls && toolCalls.length > 0 && { toolCalls }),
      ...(finishReason && { finishReason }),
      usage: {
        promptTokens: u?.prompt_tokens ?? 0,
        completionTokens: u?.completion_tokens ?? 0,
        ...(cachedTokens > 0 && { cachedTokens }),
        ...(reasoningTokens > 0 && { reasoningTokens }),
        ...(costUsd !== null ? { costUsd } : {}),
      },
      ...(routingInfo && { routing: routingInfo }),
    };
    return new Response(JSON.stringify(responseBody), {
      status: 200,
      headers: { "Content-Type": "application/json", ...gwHeaders },
    });
  }

  // ── Streaming path ───────────────────────────────────────────────────────
  // Tap the raw response bytes via ReadableStream.tee() so we can extract
  // cost_usd from the gateway_metadata SSE event the OpenAI SDK discards.
  // For OpenAI passthrough the event is emitted after data:[DONE]; for
  // Anthropic translate it arrives before [DONE] as a named SSE event —
  // either way the SDK never surfaces it as a typed ChatCompletionChunk.
  let rawTapPromise: Promise<string> = Promise.resolve("");

  const tappingFetch: typeof globalThis.fetch = async (url, init) => {
    const res = await fetch(url, init);
    if (res.body) {
      const [sdkBody, tapBody] = res.body.tee();
      rawTapPromise = (async () => {
        const reader = tapBody.getReader();
        const dec = new TextDecoder();
        let buf = "";
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            buf += dec.decode(value, { stream: true });
          }
          buf += dec.decode();
        } catch { /* cancelled or network error — use what was buffered */ }
        return buf;
      })();
      return new Response(sdkBody, {
        status: res.status,
        statusText: res.statusText,
        headers: res.headers,
      });
    }
    return res;
  };

  let stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;
  let gwHeaders: Record<string, string> = {};
  try {
    const streamClient = new OpenAI({
      apiKey: bearerToken,
      baseURL: gatewayBaseUrl(),
      fetch: tappingFetch,
    });
    const { data, response: rawRes } = await streamClient.chat.completions.create(
      {
        ...sharedParams,
        stream: true,
        stream_options: { include_usage: true },
      } as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming,
      { signal: req.signal },
    ).withResponse();
    stream = data;
    gwHeaders = pickGatewayHeaders(rawRes.headers);
  } catch (err) {
    if (err instanceof OpenAI.APIError) {
      return jsonError(err.message, err.status ?? 502);
    }
    return jsonError(
      err instanceof Error ? err.message : "Gateway request failed.",
      502,
    );
  }

  // Re-stream to the browser as NDJSON. Content deltas arrive as {"t":"d","c":"..."}
  // lines; after all content a final {"t":"u","p":<prompt>,"c":<completion>} line
  // carries the token counts. A mid-stream failure aborts with an error.
  const encoder = new TextEncoder();

  function ndjson(line: PlaygroundStreamLine): Uint8Array {
    return encoder.encode(JSON.stringify(line) + "\n");
  }

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        let usage: OpenAI.Chat.Completions.ChatCompletionChunk["usage"] = null;
        // The finish_reason lands on the final content chunk (before the usage-only
        // chunk); keep the last non-null value seen.
        let finishReason: string | undefined;
        // Accumulate streaming tool call argument fragments keyed by index.
        const tcAcc = new Map<number, { id: string; name: string; arguments: string }>();
        // Track which indices have had their name emitted so we can show the
        // tool call name in the UI as soon as it's known, without waiting for
        // all arguments to stream in.
        const tcNameEmitted = new Set<number>();
        for await (const chunk of stream) {
          if (req.signal.aborted) break;
          const delta = chunk.choices[0]?.delta;
          if (delta?.content) controller.enqueue(ndjson({ t: "d", c: delta.content }));
          if (delta?.tool_calls) {
            let hasNewName = false;
            for (const tc of delta.tool_calls) {
              const existing = tcAcc.get(tc.index) ?? { id: "", name: "", arguments: "" };
              const updated = {
                id: tc.id ?? existing.id,
                name: tc.function?.name ?? existing.name,
                arguments: existing.arguments + (tc.function?.arguments ?? ""),
              };
              tcAcc.set(tc.index, updated);
              if (updated.name && !tcNameEmitted.has(tc.index)) {
                tcNameEmitted.add(tc.index);
                hasNewName = true;
              }
            }
            if (hasNewName) {
              const calls = [...tcAcc.entries()].sort(([a], [b]) => a - b).map(([, v]) => v);
              controller.enqueue(ndjson({ t: "tc", calls }));
            }
          }
          const fr = chunk.choices[0]?.finish_reason;
          if (fr) finishReason = fr;
          if (chunk.usage) usage = chunk.usage;
        }
        if (tcAcc.size > 0) {
          const calls = [...tcAcc.entries()]
            .sort(([a], [b]) => a - b)
            .map(([, v]) => v);
          controller.enqueue(ndjson({ t: "tc", calls }));
        }
        if (usage) {
          const ca = usage.prompt_tokens_details?.cached_tokens ?? 0;
          const r = usage.completion_tokens_details?.reasoning_tokens ?? 0;
          const meta = extractGatewayMeta(await rawTapPromise);
          controller.enqueue(
            ndjson({
              t: "u",
              p: usage.prompt_tokens,
              c: usage.completion_tokens,
              ...(ca > 0 ? { ca } : {}),
              ...(r > 0 ? { r } : {}),
              ...(meta.cost !== null ? { cost: meta.cost } : {}),
              ...(finishReason ? { fr: finishReason } : {}),
              ...(meta.routing ? { routing: meta.routing } : {}),
            }),
          );
        }
        controller.close();
      } catch (err) {
        console.error("Playground stream error:", err);
        controller.error(err);
      }
    },
  });

  return new Response(readable, {
    status: 200,
    headers: {
      "Content-Type": "application/x-ndjson",
      "Cache-Control": "no-cache, no-transform",
      ...gwHeaders,
    },
  });
}
