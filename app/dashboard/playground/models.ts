// Single source of truth for all models the Playground exposes.
// Model IDs are forwarded verbatim to the gateway, which routes to the
// correct upstream provider based on the model name.
export const PLAYGROUND_MODEL_GROUPS = [
  {
    provider: "OpenAI",
    key: "openai" as const,
    models: [
      { id: "gpt-4o", label: "GPT-4o" },
      { id: "gpt-4o-mini", label: "GPT-4o mini" },
      { id: "o3-mini", label: "o3-mini" },
      { id: "gpt-4-turbo", label: "GPT-4 Turbo" },
    ],
  },
  {
    provider: "Anthropic",
    key: "anthropic" as const,
    models: [
      { id: "claude-opus-4-8", label: "Claude Opus 4" },
      { id: "claude-sonnet-4-6", label: "Claude Sonnet 4" },
      { id: "claude-haiku-4-5-20251001", label: "Claude Haiku 4" },
      { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet" },
      { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku" },
    ],
  },
  {
    provider: "Google",
    key: "google" as const,
    models: [
      { id: "gemini-2.5-pro-preview-06-05", label: "Gemini 2.5 Pro" },
      { id: "gemini-2.0-flash", label: "Gemini 2.0 Flash" },
      { id: "gemini-1.5-pro", label: "Gemini 1.5 Pro" },
      { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" },
    ],
  },
];

// Flat list — used by the Zod validation schema.
export const PLAYGROUND_MODELS = PLAYGROUND_MODEL_GROUPS.flatMap((g) => g.models);

export const DEFAULT_MODEL = "gpt-4o-mini";

// Keyed by provider — used by the fallback target selector.
export const FALLBACK_MODELS = Object.fromEntries(
  PLAYGROUND_MODEL_GROUPS.map((g) => [g.key, g.models]),
) as Record<"openai" | "anthropic" | "google", { id: string; label: string }[]>;
