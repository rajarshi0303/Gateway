import { z } from "zod";

// Mirror of the backend's guardrail config schema
// (Backend/src/guardrails/types.ts). Kept in sync by hand — the backend
// validates again on PUT /guardrails, this is the client-side guard.

export const PII_TYPES = ["email", "phone", "ssn", "credit_card", "ip"] as const;
export type PiiType = (typeof PII_TYPES)[number];

// Mirror of the backend's MODERATION_CATEGORIES (OpenAI omni-moderation keys).
export const MODERATION_CATEGORIES = [
  "hate",
  "hate/threatening",
  "harassment",
  "harassment/threatening",
  "self-harm",
  "self-harm/intent",
  "self-harm/instructions",
  "sexual",
  "sexual/minors",
  "violence",
  "violence/graphic",
  "illicit",
  "illicit/violent",
] as const;
export type ModerationCategory = (typeof MODERATION_CATEGORIES)[number];

export type PiiAction = "disabled" | "detect" | "mask" | "block";
export type WarnAction = "disabled" | "warn" | "block";
export type ModerationAction = "disabled" | "detect" | "block";
// Custom regex rules have a per-rule action (no "disabled" — a rule is turned
// off via its `enabled` flag instead).
export type CustomRegexAction = "detect" | "mask" | "block";

// Mirror of the backend caps (Backend/src/guardrails/types.ts). The backend
// re-validates on PUT — including a `safe-regex` ReDoS check we can't run here —
// so an unsafe pattern is rejected server-side and surfaced via the save toast.
export const MAX_CUSTOM_REGEX_RULES = 50;
export const MAX_CUSTOM_REGEX_PATTERN_LEN = 300;
export const CUSTOM_REGEX_ALLOWED_FLAGS = /^[gimsu]*$/;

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

const contentModerationConfigSchema = z.object({
  action: z.enum(["disabled", "detect", "block"]),
  categories: z.array(z.enum(MODERATION_CATEGORIES)).nonempty().optional(),
  threshold: z.number().min(0).max(1).default(0.5),
});

const customRegexRuleSchema = z
  .object({
    id: z.string().trim().min(1),
    label: z.string().trim().min(1).max(64),
    pattern: z.string().min(1).max(MAX_CUSTOM_REGEX_PATTERN_LEN),
    flags: z.string().max(8).regex(CUSTOM_REGEX_ALLOWED_FLAGS).optional(),
    action: z.enum(["detect", "mask", "block"]),
    enabled: z.boolean().default(true),
  })
  .superRefine((rule, ctx) => {
    // Compile check for instant client-side feedback. The backend additionally
    // runs the ReDoS (safe-regex) guard.
    try {
      new RegExp(rule.pattern, rule.flags);
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pattern"],
        message: `Invalid regular expression: ${
          err instanceof Error ? err.message : String(err)
        }`,
      });
    }
  });

const customRegexConfigSchema = z.object({
  rules: z.array(customRegexRuleSchema).max(MAX_CUSTOM_REGEX_RULES).default([]),
});

export const guardrailConfigSchema = z
  .object({
    pii: piiConfigSchema.optional(),
    prompt_injection: promptInjectionConfigSchema.optional(),
    keyword_blocking: keywordBlockingConfigSchema.optional(),
    max_input_tokens: maxInputTokensConfigSchema.optional(),
    content_moderation: contentModerationConfigSchema.optional(),
    custom_regex: customRegexConfigSchema.optional(),
  })
  .strict();

export const guardrailSettingsSchema = z.object({
  enabled: z.boolean(),
  config: guardrailConfigSchema,
});

export type GuardrailConfig = z.infer<typeof guardrailConfigSchema>;
export type GuardrailSettings = z.infer<typeof guardrailSettingsSchema>;
export type CustomRegexRule = z.infer<typeof customRegexRuleSchema>;
export type CustomRegexConfig = z.infer<typeof customRegexConfigSchema>;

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
  content_moderation: "Content moderation",
  custom_regex: "Custom regex rules",
};

export const MODERATION_CATEGORY_LABELS: Record<ModerationCategory, string> = {
  hate: "Hate",
  "hate/threatening": "Hate (threatening)",
  harassment: "Harassment",
  "harassment/threatening": "Harassment (threatening)",
  "self-harm": "Self-harm",
  "self-harm/intent": "Self-harm (intent)",
  "self-harm/instructions": "Self-harm (instructions)",
  sexual: "Sexual",
  "sexual/minors": "Sexual (minors)",
  violence: "Violence",
  "violence/graphic": "Violence (graphic)",
  illicit: "Illicit",
  "illicit/violent": "Illicit (violent)",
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

export interface GuardrailViolationStats {
  today: number;
  week: number;
  blocked: number;
  total: number;
}

export interface GuardrailViolationsPage {
  data: GuardrailViolation[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ---- Policy Simulator (POST /guardrails/simulate) -----------------------
// Mirror of the backend SimulationResult (Backend/src/guardrails/simulator.ts).
// Validates the response of the simulate proxy on the client.
export const SIMULATION_STATUSES = [
  "pass",
  "detect",
  "mask",
  "warn",
  "block",
] as const;
export type SimulationStatus = (typeof SIMULATION_STATUSES)[number];

export const simulationResponseSchema = z.object({
  data: z.object({
    engineEnabled: z.boolean(),
    decision: z.enum(["allow", "block"]),
    results: z.array(
      z.object({
        guardrailType: z.string(),
        // Tolerate unknown/new statuses so a future guardrail is never dropped.
        status: z.string(),
        reason: z.string(),
      }),
    ),
  }),
});

export type SimGuardrailResult = z.infer<
  typeof simulationResponseSchema
>["data"]["results"][number];
export type SimulationResult = z.infer<typeof simulationResponseSchema>["data"];
