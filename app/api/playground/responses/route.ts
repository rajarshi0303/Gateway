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
  } = parsed.data;

  // Translate playground field names to Responses API field names.
  const responsesBody: Record<string, unknown> = {
    model,
    // messages[] → input[] (user/assistant only; no tool role in Responses mode)
    input: messages.map((m) =>
      m.role === "user"
        ? { role: "user", content: m.content }
        : { role: "assistant", content: m.content ?? "" },
    ),
    stream: streamMode,
    ...(system?.trim() && { instructions: system.trim() }),
    ...(temperature !== undefined && { temperature }),
    ...(maxTokens !== undefined && { max_output_tokens: maxTokens }),
    ...(topP !== undefined && { top_p: topP }),
    ...(metadata !== undefined && { metadata }),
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

    const u = json.usage ?? {};
    const ca = u.input_tokens_details?.cached_tokens ?? 0;
    const r = u.output_tokens_details?.reasoning_tokens ?? 0;
    // The gateway injects cost_usd into usage; extract via cast.
    const rawUsage = u as Record<string, unknown>;
    const costUsd: number | null =
      typeof rawUsage.cost_usd === "number" ? (rawUsage.cost_usd as number) : null;

    const responseBody: PlaygroundNonStreamResponse = {
      content: textContent,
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
        // All other event types (response.created, response.output_item.added, etc.) are skipped.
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
            if (buffer.trim()) processEvent(buffer);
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
