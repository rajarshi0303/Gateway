import { z } from "zod";

// Mirror of the backend's guardrail config schema
// (Backend/src/guardrails/types.ts). Kept in sync by hand — the backend
// validates again on PUT /guardrails, this is the client-side guard.

export const PII_TYPES = ["email", "phone", "ssn", "credit_card", "ip"] as const;
export type PiiType = (typeof PII_TYPES)[number];

export type PiiAction = "disabled" | "detect" | "mask" | "block";
export type WarnAction = "disabled" | "warn" | "block";

const piiConfigSchema = z.object({
  action: z.enum(["disabled", "detect", "mask", "block"]),
  types: z.array(z.enum(PII_TYPES)).nonempty().optional(),
});

const promptInjectionConfigSchema = z.object({
  action: z.enum(["disabled", "warn", "block"]),
});

const keywordBlockingConfigSchema = z.object({
  action: z.enum(["disabled", "warn", "block"]),
  keywords: z.array(z.string().trim().min(1)).default([]),
});

const maxInputTokensConfigSchema = z.object({
  limit: z.number().int().positive(),
});

const maxCostPerRequestConfigSchema = z.object({
  limit_usd: z.number().positive(),
  // Cost-Aware Routing (opt-in). When true, an over-limit `model: "auto"` request
  // tries cheaper candidate models instead of being blocked. Backend validates
  // `candidates` against the routing catalog on PUT /guardrails.
  cost_aware_routing: z.boolean().optional(),
  candidates: z.array(z.string().min(1)).nonempty().optional(),
});

export const guardrailConfigSchema = z
  .object({
    pii: piiConfigSchema.optional(),
    prompt_injection: promptInjectionConfigSchema.optional(),
    keyword_blocking: keywordBlockingConfigSchema.optional(),
    max_input_tokens: maxInputTokensConfigSchema.optional(),
    max_cost_per_request: maxCostPerRequestConfigSchema.optional(),
  })
  .strict();

export const guardrailSettingsSchema = z.object({
  enabled: z.boolean(),
  config: guardrailConfigSchema,
});

export type GuardrailConfig = z.infer<typeof guardrailConfigSchema>;
export type GuardrailSettings = z.infer<typeof guardrailSettingsSchema>;

// ---- UI label maps -------------------------------------------------------

export const PII_TYPE_LABELS: Record<PiiType, string> = {
  email: "Email",
  phone: "Phone",
  ssn: "SSN",
  credit_card: "Credit card",
  ip: "IP address",
};

export const GUARDRAIL_TYPE_LABELS: Record<string, string> = {
  pii: "PII detection",
  prompt_injection: "Prompt injection",
  keyword_blocking: "Keyword blocking",
  max_input_tokens: "Maximum Allowed Input Tokens",
  max_cost_per_request: "Max cost per request",
};

// A violation row as returned by GET /guardrails/violations.
export interface GuardrailViolation {
  id: string;
  request_id: string;
  guardrail_type: string;
  phase: string;
  action: string;
  reason: string;
  model: string | null;
  provider: string | null;
  created_at: string;
}
