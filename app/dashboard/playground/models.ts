// Curated list of models the Playground exposes. These are forwarded verbatim as
// the `model` field to the gateway, which resolves the provider (OpenAI passthrough)
// from the name. Keep in sync with models the org's provider key supports.
export const PLAYGROUND_MODELS = [
  { id: "gpt-4o", label: "GPT-4o" },
  { id: "gpt-4o-mini", label: "GPT-4o mini" },
  { id: "o3-mini", label: "o3-mini" },
] as const;

export const DEFAULT_MODEL: (typeof PLAYGROUND_MODELS)[number]["id"] =
  "gpt-4o-mini";

// Per-provider model lists used by the fallback target selector.
export const FALLBACK_MODELS: Record<
  "openai" | "anthropic" | "google",
  { id: string; label: string }[]
> = {
  openai: [
    { id: "gpt-4o", label: "GPT-4o" },
    { id: "gpt-4o-mini", label: "GPT-4o mini" },
    { id: "o3-mini", label: "o3-mini" },
    { id: "gpt-4-turbo", label: "GPT-4 Turbo" },
  ],
  anthropic: [
    { id: "claude-opus-4-8", label: "Claude Opus 4" },
    { id: "claude-sonnet-4-6", label: "Claude Sonnet 4" },
    { id: "claude-haiku-4-5-20251001", label: "Claude Haiku 4" },
    { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
    { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" },
  ],
  google: [
    { id: "gemini-2.5-pro-preview-06-05", label: "Gemini 2.5 Pro" },
    { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
    { id: "gemini-1.5-pro", label: "Gemini 1.5 Pro" },
    { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
  ],
};
