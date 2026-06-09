import { auth } from "@clerk/nextjs/server";
import OpenAI from "openai";
import { playgroundChatSchema } from "@/lib/validations/playground";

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

// Gateway observability headers forwarded verbatim to the browser.
const GATEWAY_HEADERS = [
  "x-request-id",
  "x-ratelimit-limit-requests",
  "x-ratelimit-remaining-requests",
  "x-ratelimit-reset-requests",
  "x-ratelimit-limit-tokens",
  "x-ratelimit-remaining-tokens",
  "x-ratelimit-reset-tokens",
  "x-ratelimit-limit-input-tokens",
  "x-ratelimit-remaining-input-tokens",
  "x-ratelimit-reset-input-tokens",
  "x-ratelimit-limit-output-tokens",
  "x-ratelimit-remaining-output-tokens",
  "x-ratelimit-reset-output-tokens",
  "anthropic-ratelimit-requests-limit",
  "anthropic-ratelimit-requests-remaining",
  "anthropic-ratelimit-requests-reset",
  "anthropic-ratelimit-tokens-limit",
  "anthropic-ratelimit-tokens-remaining",
  "anthropic-ratelimit-tokens-reset",
  "anthropic-ratelimit-input-tokens-limit",
  "anthropic-ratelimit-input-tokens-remaining",
  "anthropic-ratelimit-input-tokens-reset",
  "anthropic-ratelimit-output-tokens-limit",
  "anthropic-ratelimit-output-tokens-remaining",
  "anthropic-ratelimit-output-tokens-reset",
  "retry-after",
] as const;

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
//   {"t":"d","c":"<content delta>"}                          — text delta
//   {"t":"u","p":<prompt>,"c":<completion>,"ca"?,"r"?}      — final usage
//     ca = cached prompt tokens (omitted when 0)
//     r  = reasoning/thinking tokens (omitted when 0)
type DeltaLine = { t: "d"; c: string };
type UsageLine = { t: "u"; p: number; c: number; ca?: number; r?: number };
export type PlaygroundStreamLine = DeltaLine | UsageLine;

// Non-streaming response shape.
export type PlaygroundNonStreamResponse = {
  content: string;
  usage: {
    promptTokens: number;
    completionTokens: number;
    cachedTokens?: number;
    reasoningTokens?: number;
  };
};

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
  } = parsed.data;

  const { getToken } = await auth();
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
    openaiMessages.push({ role: m.role, content: m.content });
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
  };

  // ── Non-streaming path ───────────────────────────────────────────────────
  if (!streamMode) {
    let completion: OpenAI.Chat.Completions.ChatCompletion;
    let gwHeaders: Record<string, string> = {};
    try {
      const { data, response: rawRes } = await client.chat.completions.create(
        { ...sharedParams, stream: false } as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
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
    const content = completion.choices[0]?.message?.content ?? "";
    const u = completion.usage;
    const cachedTokens = u?.prompt_tokens_details?.cached_tokens ?? 0;
    const reasoningTokens = u?.completion_tokens_details?.reasoning_tokens ?? 0;
    const responseBody: PlaygroundNonStreamResponse = {
      content,
      usage: {
        promptTokens: u?.prompt_tokens ?? 0,
        completionTokens: u?.completion_tokens ?? 0,
        ...(cachedTokens > 0 && { cachedTokens }),
        ...(reasoningTokens > 0 && { reasoningTokens }),
      },
    };
    return new Response(JSON.stringify(responseBody), {
      status: 200,
      headers: { "Content-Type": "application/json", ...gwHeaders },
    });
  }

  // ── Streaming path ───────────────────────────────────────────────────────
  // Open the upstream stream. Errors before the first byte (e.g. missing
  // provider key, unknown model, 4xx/5xx from the gateway) surface here as
  // OpenAI.APIError and are returned as JSON so the client can show them.
  let stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;
  let gwHeaders: Record<string, string> = {};
  try {
    const { data, response: rawRes } = await client.chat.completions.create(
      {
        ...sharedParams,
        stream: true,
        stream_options: { include_usage: true },
      } as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming,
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
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) controller.enqueue(ndjson({ t: "d", c: delta }));
          if (chunk.usage) usage = chunk.usage;
        }
        if (usage) {
          const ca = usage.prompt_tokens_details?.cached_tokens ?? 0;
          const r = usage.completion_tokens_details?.reasoning_tokens ?? 0;
          controller.enqueue(
            ndjson({
              t: "u",
              p: usage.prompt_tokens,
              c: usage.completion_tokens,
              ...(ca > 0 ? { ca } : {}),
              ...(r > 0 ? { r } : {}),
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
