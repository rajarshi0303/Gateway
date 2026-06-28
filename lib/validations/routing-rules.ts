import { z } from "zod";

// Routing goals supported by the gateway's "auto" routing engine. Mirrors the
// backend (src/routing/extract-routing.ts).
export const ROUTING_GOALS = [
  "cheapest",
  "fastest",
  "best_quality",
  "balanced",
] as const;
export type RoutingGoal = (typeof ROUTING_GOALS)[number];

// IF condition — discriminated on `field`, mirroring the backend Zod schema in
// src/routes/routing-rules.route.ts. A task label only supports equality; a
// prompt_tokens threshold supports numeric comparisons.
export const ruleConditionSchema = z.discriminatedUnion("field", [
  z.object({
    field: z.literal("task"),
    operator: z.literal("eq"),
    value: z.string().trim().min(1, "Enter a task label."),
  }),
  z.object({
    field: z.literal("prompt_tokens"),
    operator: z.enum(["eq", "gt", "gte", "lt", "lte"]),
    value: z.number().int("Enter a whole number.").nonnegative("Must be ≥ 0."),
  }),
]);

// THEN route to — the model must be one the backend catalog knows about. We
// don't re-list the catalog here (it's fetched from the backend and drives the
// dropdown); the backend re-validates `model` against the catalog on POST.
export const ruleActionSchema = z.object({
  model: z.string().trim().min(1, "Select a model."),
  provider: z.enum(["openai", "anthropic"]).optional(),
});

export const createRoutingRuleSchema = z.object({
  enabled: z.boolean().default(true),
  priority: z
    .number()
    .int("Priority must be a whole number.")
    .min(0, "Priority must be ≥ 0.")
    .max(10_000, "Priority must be ≤ 10000.")
    .default(100),
  condition: ruleConditionSchema,
  action: ruleActionSchema,
});

export const deleteRoutingRuleSchema = z.object({
  id: z.string().uuid(),
});

// Input type (pre-defaults) — what the create dialog passes to the server action.
export type CreateRoutingRuleInput = z.input<typeof createRoutingRuleSchema>;
export type RuleField = "task" | "prompt_tokens";
export type RuleOperator = "eq" | "gt" | "gte" | "lt" | "lte";

// UI label map — internal API field names stay `task` / `prompt_tokens`.
export const RULE_FIELD_LABELS: Record<RuleField, string> = {
  task: "task",
  prompt_tokens: "Route Based on Input Tokens",
};
