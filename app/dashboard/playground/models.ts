// Single source of truth for all models the Playground exposes.
// Model IDs are forwarded verbatim to the gateway, which routes to the
// correct upstream provider based on the model name.
// `supportsVision` marks models that accept image content blocks. The gateway
// forwards images to any model; gating in the UI prevents confusing upstream
// 400s from text-only models (o3-mini, claude-3-5-haiku).
export const PLAYGROUND_MODEL_GROUPS = [
  {
    provider: "OpenAI",
    key: "openai" as const,
    models: [
      { id: "gpt-4o",       label: "GPT-4o",       supportsVision: true },
      { id: "gpt-4o-mini",  label: "GPT-4o mini",  supportsVision: true },
      { id: "o3-mini",      label: "o3-mini"       },
      { id: "gpt-4-turbo",  label: "GPT-4 Turbo",  supportsVision: true },
    ],
  },
  {
    provider: "Anthropic",
    key: "anthropic" as const,
    models: [
      { id: "claude-opus-4-8",            label: "Claude Opus 4",     supportsVision: true },
      { id: "claude-sonnet-4-6",          label: "Claude Sonnet 4",   supportsVision: true },
      { id: "claude-haiku-4-5-20251001",  label: "Claude Haiku 4",    supportsVision: true },
      { id: "claude-3-5-sonnet-20241022", label: "Claude 3.5 Sonnet", supportsVision: true },
      { id: "claude-3-5-haiku-20241022",  label: "Claude 3.5 Haiku"  },
    ],
  },
];

// Flat list — used by the Zod validation schema.
export const PLAYGROUND_MODELS = PLAYGROUND_MODEL_GROUPS.flatMap((g) => g.models);

export const DEFAULT_MODEL = "gpt-4o-mini";

// Intelligent routing pseudo-model. Kept out of PLAYGROUND_MODEL_GROUPS so it
// never leaks into the Compare selector or the fallback-target dropdown. It's
// Chat-Completions-only and offered as its own group in the chat model selector.
export const AUTO_MODEL = { id: "auto", label: "Auto (Intelligent Routing)" } as const;

// Routing goals the gateway accepts (see Backend src/routing/extract-routing.ts).
// "balanced" is the gateway default and listed first.
export const ROUTING_GOALS = ["balanced", "cheapest", "fastest", "best_quality"] as const;
export type RoutingGoal = (typeof ROUTING_GOALS)[number];

// Whether a model accepts image content blocks. Unknown model IDs default to
// false so the attach control stays hidden unless explicitly opted in.
export function modelSupportsVision(modelId: string): boolean {
  return PLAYGROUND_MODELS.some(
    (m) => m.id === modelId && "supportsVision" in m && m.supportsVision === true,
  );
}

// Keyed by provider — used by the fallback target selector.
export const FALLBACK_MODELS = Object.fromEntries(
  PLAYGROUND_MODEL_GROUPS.map((g) => [g.key, g.models]),
) as Record<"openai" | "anthropic", { id: string; label: string }[]>;
