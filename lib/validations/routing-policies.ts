import { z } from "zod";

// Feature Routing Policies (Intelligent Routing V2). One policy per feature per
// org, plus an optional Default Routing Policy. Mirrors the backend Zod schema
// in src/routes/routing-policies.route.ts; the backend re-validates on write.

export const ROUTING_GOALS = [
  "cheapest",
  "fastest",
  "best_quality",
  "balanced",
] as const;
export type RoutingGoal = (typeof ROUTING_GOALS)[number];

export const GOAL_LABELS: Record<RoutingGoal, string> = {
  cheapest: "Cheapest",
  fastest: "Fastest",
  best_quality: "Best quality",
  balanced: "Balanced",
};

export const CAPABILITY_KEYS = ["reasoning", "coding", "vision", "tools"] as const;
export type CapabilityKey = (typeof CAPABILITY_KEYS)[number];

export const CAPABILITY_LABELS: Record<CapabilityKey, string> = {
  reasoning: "Reasoning",
  coding: "Coding",
  vision: "Vision",
  tools: "Tool calling",
};

export const PROVIDERS = ["openai", "anthropic"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};

export const POLICY_OPERATORS = ["eq", "gt", "gte", "lt", "lte"] as const;
export type PolicyOperator = (typeof POLICY_OPERATORS)[number];

export const OPERATOR_LABELS: Record<PolicyOperator, string> = {
  eq: "=",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
};

// Migrated Input-Token rule: when the estimated prompt size matches, pin the
// action model (overrides goal ranking).
export const inputTokenSchema = z.object({
  operator: z.enum(POLICY_OPERATORS),
  value: z.number().int("Enter a whole number.").nonnegative("Must be ≥ 0."),
  action: z.object({
    model: z.string().trim().min(1, "Select a model."),
    provider: z.enum(PROVIDERS).optional(),
  }),
});

export const policyFormSchema = z
  .object({
    // Either a named feature, or the org Default Routing Policy.
    feature: z.string().trim().min(1).nullable().optional(),
    is_default: z.boolean().default(false),
    goal: z.enum(ROUTING_GOALS),
    required_capabilities: z.array(z.enum(CAPABILITY_KEYS)).default([]),
    preferred_providers: z.array(z.enum(PROVIDERS)).default([]),
    preferred_models: z.array(z.string().trim().min(1)).default([]),
    input_token: inputTokenSchema.nullable().optional(),
    // Force this policy to always route to one model, skipping every other
    // setting (capabilities, preferences, input-token rule, goal).
    pinned_model: z.string().trim().min(1).nullable().optional(),
    enabled: z.boolean().default(true),
  })
  .refine((p) => (p.is_default ? !p.feature : !!p.feature), {
    message: "Provide a feature name, or mark it the default policy.",
    path: ["feature"],
  });

export const updatePolicySchema = z.object({
  id: z.string().uuid(),
});

// Input type (pre-defaults) — what the form passes to the server action.
export type PolicyFormInput = z.input<typeof policyFormSchema>;
