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
  const { model, system, messages, temperature, maxTokens, topP } = parsed.data;

  // Authenticate exactly like lib/backend/client.ts: forward the caller's Clerk
  // session token. The gateway's requireGatewayAuth resolves the org from it.
  const { getToken } = await auth();
  const token = await getToken();
  if (!token) {
    return jsonError("No active session.", 401);
  }

  const client = new OpenAI({ apiKey: token, baseURL: gatewayBaseUrl() });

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

  // Open the upstream stream. Errors before the first byte (e.g. missing
  // provider key, unknown model, 4xx/5xx from the gateway) surface here as
  // OpenAI.APIError and are returned as JSON so the client can show them.
  let stream: AsyncIterable<OpenAI.Chat.Completions.ChatCompletionChunk>;
  try {
    stream = await client.chat.completions.create({
      model,
      messages: openaiMessages,
      stream: true,
      ...(temperature !== undefined && { temperature }),
      ...(maxTokens !== undefined && { max_tokens: maxTokens }),
      ...(topP !== undefined && { top_p: topP }),
    });
  } catch (err) {
    if (err instanceof OpenAI.APIError) {
      return jsonError(err.message, err.status ?? 502);
    }
    return jsonError(
      err instanceof Error ? err.message : "Gateway request failed.",
      502,
    );
  }

  // Re-stream the content deltas to the browser as plain text. A mid-stream
  // failure aborts the response stream with an error — never swallowed.
  const encoder = new TextEncoder();
  const readable = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          const delta = chunk.choices[0]?.delta?.content;
          if (delta) controller.enqueue(encoder.encode(delta));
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
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
    },
  });
}
