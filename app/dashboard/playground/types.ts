// Shared playground types — used by the chat client, the compare client, and
// the extracted settings/request/stream modules. Kept client-safe (no server
// imports) so the compare page never pulls in a route module at runtime.

// Re-export the wire types from the chat route as type-only (erased at build),
// so consumers import them from here instead of reaching into the route file.
export type { PlaygroundStreamLine, PlaygroundNonStreamResponse, RoutingInfo } from "@/app/api/playground/chat/route";

export type ToolCallItem = { id: string; name: string; arguments: string };

// OpenAI-shaped user content parts (vision). The gateway forwards these to
// OpenAI verbatim and translates `image_url` blocks to Anthropic image blocks.
export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

// A staged image attachment before it's sent. `url` is a base64 data URL
// (kind "file") or an http(s) URL (kind "url").
export type Attachment = { id: string; url: string; name?: string; kind: "file" | "url" };

export type Message =
  | { role: "user"; content: string | ContentPart[] }
  | { role: "assistant"; content: string; toolCalls?: ToolCallItem[] }
  | { role: "tool"; tool_call_id: string; content: string; toolName?: string };

export type Usage = {
  promptTokens: number;
  completionTokens: number;
  cachedTokens?: number;
  reasoningTokens?: number;
  costUsd?: number | null;
};

export type ProviderId = "openai" | "anthropic";
export type FallbackTarget = { provider: ProviderId; model: string };
export type ToolDef = { name: string; description: string; parametersText: string };
// Chat-Completions-shaped tool_choice: the string modes plus a forced function.
export type ToolChoice = "auto" | "required" | "none" | { type: "function"; function: { name: string } };

// API message shape sent over the wire (OpenAI Chat Completions style).
export type ApiMessage =
  | { role: "user"; content: string | ContentPart[] }
  | {
      role: "assistant";
      content: string | null;
      tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[];
    }
  | { role: "tool"; tool_call_id: string; content: string };
