import { auth } from "@clerk/nextjs/server";
import { playgroundResponsesSchema } from "@/lib/validations/playground";
import type { PlaygroundNonStreamResponse, PlaygroundStreamLine } from "@/app/api/playground/chat/route";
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
  return url.replace(/\/$/, "");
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

// Responses API usage shape (from `response.completed` / `response.incomplete`).
interface ResponsesUsage {
  input_tokens?: number;
  output_tokens?: number;
  input_tokens_details?: { cached_tokens?: number };
  output_tokens_details?: { reasoning_tokens?: number };
}

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const parsed = playgroundResponsesSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid request.", 400);
  }

  const { userId, orgId, getToken } = await auth();
  if (!userId || !orgId) return jsonError("Unauthorized.", 401);
  const bearerToken = await getToken();
  if (!bearerToken) return jsonError("No active session.", 401);

  const {
    model,
    system,
    messages,
    temperature,
    maxTokens,
    topP,
    stream: streamMode = true,
    metadata,
    tools,
    tool_choice,
    responseFormat,
    retry,
    timeout: timeoutCfg,
  } = parsed.data;

  // messages[] → Responses `input[]`. User/assistant turns map to role items;
  // assistant `tool_calls` and `tool` results become typed `function_call` /
  // `function_call_output` items (paired by call_id) so tool round-trips work.
  const input: Record<string, unknown>[] = [];
  for (const m of messages) {
    if (m.role === "user") {
      input.push({ role: "user", content: m.content });
    } else if (m.role === "tool") {
      input.push({ type: "function_call_output", call_id: m.tool_call_id, output: m.content });
    } else {
      // assistant — emit any text first, then one function_call item per tool call
      if (typeof m.content === "string" && m.content.trim().length > 0) {
        input.push({ role: "assistant", content: m.content });
      }
      for (const tc of m.tool_calls ?? []) {
        input.push({
          type: "function_call",
          call_id: tc.id,
          name: tc.function.name,
          arguments: tc.function.arguments,
        });
      }
    }
  }

  // Chat-shaped structured output → Responses `text.format`. `response_format`
  // is deprecated on Responses; the schema fields are flattened under `format`.
  let text: { format: Record<string, unknown> } | undefined;
  if (responseFormat) {
    text =
      responseFormat.type === "json_object"
        ? { format: { type: "json_object" } }
        : {
            format: {
              type: "json_schema",
              name: responseFormat.json_schema.name,
              schema: responseFormat.json_schema.schema,
              ...(responseFormat.json_schema.strict !== undefined && {
                strict: responseFormat.json_schema.strict,
              }),
            },
          };
  }

  // Chat-shaped function tools → Responses flattened tools (name/parameters at
  // the top level, not nested under `function`).
  const responsesTools = tools?.map((t) => ({
    type: "function" as const,
    name: t.function.name,
    ...(t.function.description && { description: t.function.description }),
    parameters: t.function.parameters ?? { type: "object", properties: {} },
  }));

  // tool_choice: "auto"/"required"/"none" pass through; a forced function drops
  // the Chat `function` nesting.
  const responsesToolChoice =
    tool_choice === undefined
      ? undefined
      : typeof tool_choice === "string"
        ? tool_choice
        : { type: "function" as const, name: tool_choice.function.name };

  // Translate playground field names to Responses API field names.
  const responsesBody: Record<string, unknown> = {
    model,
    input,
    stream: streamMode,
    ...(system?.trim() && { instructions: system.trim() }),
    ...(temperature !== undefined && { temperature }),
    ...(maxTokens !== undefined && { max_output_tokens: maxTokens }),
    ...(topP !== undefined && { top_p: topP }),
    ...(metadata !== undefined && { metadata }),
    ...(text && { text }),
    ...(responsesTools && responsesTools.length > 0 && { tools: responsesTools }),
    ...(responsesToolChoice !== undefined && { tool_choice: responsesToolChoice }),
    // Gateway-layer reliability (stripped by the gateway before it hits OpenAI).
    // No `fallback` — the Responses API is OpenAI-only.
    ...(retry !== undefined && { retry }),
    ...(timeoutCfg !== undefined && { timeout: timeoutCfg }),
  };

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(`${gatewayBaseUrl()}/openai/v1/responses`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${bearerToken}`,
      },
      body: JSON.stringify(responsesBody),
      signal: req.signal,
    });
  } catch (err) {
    return jsonError(err instanceof Error ? err.message : "Gateway request failed.", 502);
  }

  const gwHeaders = pickGatewayHeaders(upstreamRes.headers);

  if (!upstreamRes.ok) {
    let errMsg = `Request failed (${upstreamRes.status})`;
    try {
      const errText = await upstreamRes.text();
      const errJson = JSON.parse(errText) as { error?: { message?: string } };
      errMsg = errJson.error?.message ?? errMsg;
    } catch {
      // Leave errMsg as-is if parsing fails.
    }
    return jsonError(errMsg, upstreamRes.status);
  }

  // ── Non-streaming path ─────────────────────────────────────────────────────
  if (!streamMode) {
    let json: {
      output?: Array<{
        type: string;
        text?: string;
        content?: Array<{ type: string; text?: string }>;
        // function_call items
        call_id?: string;
        id?: string;
        name?: string;
        arguments?: string;
      }>;
      usage?: ResponsesUsage;
    };
    try {
      json = await upstreamRes.json();
    } catch {
      return jsonError("Failed to parse upstream response.", 502);
    }

    // Walk the output[] array: top-level output_text items OR message containers
    // with nested content[] arrays.
    const textContent =
      json.output
        ?.flatMap((o) => {
          if (o.type === "output_text") return [o.text ?? ""];
          if (o.type === "message" && Array.isArray(o.content)) {
            return o.content
              .filter((c) => c.type === "output_text")
              .map((c) => c.text ?? "");
          }
          return [];
        })
        .join("") ?? "";

    // function_call items → toolCalls (id = call_id, used to pair the result on
    // the next turn). Mirrors the chat route's PlaygroundNonStreamResponse shape.
    const toolCalls = json.output
      ?.filter((o) => o.type === "function_call")
      .map((o) => ({
        id: o.call_id ?? o.id ?? "",
        name: o.name ?? "",
        arguments: o.arguments ?? "",
      }));

    const u = json.usage ?? {};
    const ca = u.input_tokens_details?.cached_tokens ?? 0;
    const r = u.output_tokens_details?.reasoning_tokens ?? 0;
    // The gateway injects cost_usd into usage; extract via cast.
    const rawUsage = u as Record<string, unknown>;
    const costUsd: number | null =
      typeof rawUsage.cost_usd === "number" ? (rawUsage.cost_usd as number) : null;

    const responseBody: PlaygroundNonStreamResponse = {
      content: textContent,
      ...(toolCalls && toolCalls.length > 0 && { toolCalls }),
      usage: {
        promptTokens: u.input_tokens ?? 0,
        completionTokens: u.output_tokens ?? 0,
        ...(ca > 0 && { cachedTokens: ca }),
        ...(r > 0 && { reasoningTokens: r }),
        ...(costUsd !== null ? { costUsd } : {}),
      },
    };

    return new Response(JSON.stringify(responseBody), {
      status: 200,
      headers: { "Content-Type": "application/json", ...gwHeaders },
    });
  }

  // ── Streaming path ─────────────────────────────────────────────────────────
  // Translate Responses API SSE events into the same NDJSON protocol the
  // playground client already parses (same as chat/route.ts output).
  const encoder = new TextEncoder();

  function ndjson(line: PlaygroundStreamLine): Uint8Array {
    return encoder.encode(JSON.stringify(line) + "\n");
  }

  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      if (!upstreamRes.body) {
        controller.close();
        return;
      }

      const reader = upstreamRes.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      // Buffer usage from response.completed so we can pair it with the cost
      // from the subsequent gateway_metadata event before emitting.
      let pendingUsage: ResponsesUsage | null = null;
      // Accumulate streamed function-call items, keyed by output_index. Emitted
      // as {t:"tc"} lines (same protocol the chat route + client already use).
      const fnCalls = new Map<number, { id: string; name: string; arguments: string }>();

      function emitToolCalls() {
        const calls = [...fnCalls.entries()].sort(([a], [b]) => a - b).map(([, v]) => v);
        if (calls.length > 0) controller.enqueue(ndjson({ t: "tc", calls }));
      }

      function emitUsage(u: ResponsesUsage, costUsd?: number | null) {
        const ca = u.input_tokens_details?.cached_tokens ?? 0;
        const r = u.output_tokens_details?.reasoning_tokens ?? 0;
        controller.enqueue(
          ndjson({
            t: "u",
            p: u.input_tokens ?? 0,
            c: u.output_tokens ?? 0,
            ...(ca > 0 ? { ca } : {}),
            ...(r > 0 ? { r } : {}),
            ...(costUsd != null ? { cost: costUsd } : {}),
          }),
        );
      }

      // Returns true when the stream should be torn down (error event received).
      function processEvent(rawEvent: string): boolean {
        // Collect event name and data: lines per SSE spec.
        let eventName: string | null = null;
        const dataLines: string[] = [];
        for (const line of rawEvent.split("\n")) {
          const trimmed = line.replace(/\r$/, "");
          if (trimmed.startsWith("event:")) {
            eventName = trimmed.slice(6).replace(/^ /, "");
          } else if (trimmed.startsWith("data:")) {
            dataLines.push(trimmed.slice(5).replace(/^ /, ""));
          }
        }
        if (dataLines.length === 0) return false;
        const data = dataLines.join("\n");
        if (data === "[DONE]") return false;

        // gateway_metadata: emit buffered usage with cost_usd included.
        if (eventName === "gateway_metadata") {
          try {
            const meta = JSON.parse(data) as { cost_usd?: number | null };
            if (pendingUsage) {
              emitUsage(pendingUsage, meta.cost_usd ?? null);
              pendingUsage = null;
            }
          } catch {
            if (pendingUsage) {
              emitUsage(pendingUsage);
              pendingUsage = null;
            }
          }
          return false;
        }

        let ev: {
          type?: string;
          delta?: string;
          output_index?: number;
          arguments?: string;
          item?: { type?: string; call_id?: string; name?: string; arguments?: string };
          response?: { usage?: ResponsesUsage; error?: { message?: string } };
          error?: { message?: string };
        };
        try {
          ev = JSON.parse(data);
        } catch {
          return false;
        }

        if (ev.type === "response.output_text.delta" && typeof ev.delta === "string") {
          controller.enqueue(ndjson({ t: "d", c: ev.delta }));
          return false;
        }

        // ── Function-call streaming ──
        // A function_call item begins (carries call_id + name; arguments stream
        // in via *.delta and finalize on output_item.done).
        if (ev.type === "response.output_item.added" && ev.item?.type === "function_call") {
          fnCalls.set(ev.output_index ?? 0, {
            id: ev.item.call_id ?? "",
            name: ev.item.name ?? "",
            arguments: ev.item.arguments ?? "",
          });
          emitToolCalls();
          return false;
        }
        if (
          ev.type === "response.function_call_arguments.delta" &&
          typeof ev.delta === "string"
        ) {
          const fc = fnCalls.get(ev.output_index ?? 0);
          if (fc) fc.arguments += ev.delta;
          return false;
        }
        if (ev.type === "response.output_item.done" && ev.item?.type === "function_call") {
          const oi = ev.output_index ?? 0;
          const prev = fnCalls.get(oi);
          fnCalls.set(oi, {
            id: ev.item.call_id ?? prev?.id ?? "",
            name: ev.item.name ?? prev?.name ?? "",
            arguments: ev.item.arguments ?? prev?.arguments ?? "",
          });
          emitToolCalls();
          return false;
        }

        // Both response.completed and response.incomplete carry usage.
        // Buffer it — gateway_metadata follows with cost_usd and we emit together.
        if (
          (ev.type === "response.completed" || ev.type === "response.incomplete") &&
          ev.response?.usage
        ) {
          pendingUsage = ev.response.usage;
          return false;
        }

        if (ev.type === "response.failed" || ev.type === "error") {
          const msg =
            ev.response?.error?.message ?? ev.error?.message ?? "Responses API stream error";
          controller.error(new Error(msg));
          return true;
        }
        // All other event types (response.created, response.in_progress, etc.) are skipped.
        return false;
      }

      try {
        while (true) {
          if (req.signal.aborted) {
            await reader.cancel();
            break;
          }
          const { done, value } = await reader.read();
          if (done) {
            // Flush any partial event remaining in the buffer.
            buffer += decoder.decode();
            if (buffer.trim() && processEvent(buffer)) return;
            break;
          }
          buffer += decoder.decode(value, { stream: true });
          // SSE events are separated by blank lines (\n\n).
          let sep: number;
          while ((sep = buffer.indexOf("\n\n")) !== -1) {
            const event = buffer.slice(0, sep);
            buffer = buffer.slice(sep + 2);
            if (event.trim() && processEvent(event)) {
              await reader.cancel();
              return;
            }
          }
        }
        // If gateway_metadata never arrived, emit buffered usage without cost.
        if (pendingUsage) {
          emitUsage(pendingUsage);
          pendingUsage = null;
        }
        controller.close();
      } catch (err) {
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
