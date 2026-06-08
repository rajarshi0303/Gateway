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
