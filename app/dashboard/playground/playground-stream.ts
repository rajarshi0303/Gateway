// Reusable consumer for the playground NDJSON stream emitted by
// /api/playground/chat (and /responses). Parses the newline-delimited
// {t:"d"|"tc"|"u"} lines and invokes the supplied handlers. Extracted verbatim
// from the chat client's inline loop so the compare client can reuse it.

import type { PlaygroundStreamLine, RoutingInfo, ToolCallItem, Usage } from "./types";

// Usage delivered to onUsage, with the finish reason + routing decision (for
// model "auto") surfaced from the route.
export type StreamUsage = Usage & { finishReason?: string; routing?: RoutingInfo };

export type PlaygroundStreamHandlers = {
  onDelta: (delta: string) => void;
  onToolCalls: (calls: ToolCallItem[]) => void;
  onUsage: (usage: StreamUsage) => void;
};

export async function consumePlaygroundStream(
  res: Response,
  handlers: PlaygroundStreamHandlers,
): Promise<void> {
  if (!res.body) throw new Error("No response body.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  function processStreamEvent(event: PlaygroundStreamLine) {
    if (event.t === "d") {
      handlers.onDelta(event.c);
    } else if (event.t === "tc") {
      handlers.onToolCalls(event.calls as ToolCallItem[]);
    } else if (event.t === "u") {
      const usage: StreamUsage = {
        promptTokens: event.p,
        completionTokens: event.c,
        ...(event.ca !== undefined && event.ca > 0 ? { cachedTokens: event.ca } : {}),
        ...(event.r !== undefined && event.r > 0 ? { reasoningTokens: event.r } : {}),
        ...(event.cost !== undefined ? { costUsd: event.cost } : {}),
        ...(event.fr !== undefined ? { finishReason: event.fr } : {}),
        ...(event.routing !== undefined ? { routing: event.routing } : {}),
      };
      handlers.onUsage(usage);
    }
  }

  function drainBuffer() {
    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, newlineIndex).trim();
      buffer = buffer.slice(newlineIndex + 1);
      if (!line) continue;
      let event: PlaygroundStreamLine;
      try {
        event = JSON.parse(line) as PlaygroundStreamLine;
      } catch {
        continue;
      }
      processStreamEvent(event);
    }
  }

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      // Flush any pending multibyte state and process remaining buffer.
      buffer += decoder.decode();
      const remaining = buffer.trim();
      if (remaining) {
        try {
          processStreamEvent(JSON.parse(remaining) as PlaygroundStreamLine);
        } catch {
          // ignore malformed trailing bytes
        }
      }
      break;
    }
    buffer += decoder.decode(value, { stream: true });
    drainBuffer();
  }
}
