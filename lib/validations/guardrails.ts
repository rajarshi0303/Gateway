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

export const guardrailConfigSchema = z
  .object({
    pii: piiConfigSchema.optional(),
    prompt_injection: promptInjectionConfigSchema.optional(),
    keyword_blocking: keywordBlockingConfigSchema.optional(),
    max_input_tokens: maxInputTokensConfigSchema.optional(),
    content_moderation: contentModerationConfigSchema.optional(),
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
  content_moderation: "Content moderation",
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
