// Types and pseudo-model constants for the Playground.
// The actual model list (names, providers) is loaded from the `model_pricing`
// table at runtime via GET /api/models — see app/api/models/route.ts.
// This file contains only client-safe type definitions and fixed UI constants.

export type PlaygroundModel = {
  id: string;
};

export type PlaygroundModelGroup = {
  provider: string;
  key: "openai" | "anthropic";
  models: PlaygroundModel[];
};

// Intelligent routing pseudo-model — kept separate from the DB-driven model
// groups so it never leaks into the Compare selector or the fallback-target
// dropdown. Chat-Completions-only; offered as its own group in the chat selector.
export const AUTO_MODEL = { id: "auto", label: "Auto (Intelligent Routing)" } as const;

// Routing goals the gateway accepts (see Backend src/routing/extract-routing.ts).
export const ROUTING_GOALS = ["balanced", "cheapest", "fastest", "best_quality"] as const;
export type RoutingGoal = (typeof ROUTING_GOALS)[number];
