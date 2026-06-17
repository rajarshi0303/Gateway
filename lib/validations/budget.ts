import { z } from "zod";

// Mirror of the backend's budget config schema (Backend/src/services/budget.service.ts).
// Kept in sync by hand — the backend validates again on PUT /budgets; this is the
// client-side guard.

export const ENFORCEMENT_POLICIES = [
  "notify_only",
  "hard_stop",
  "fallback_model",
] as const;
export type EnforcementPolicy = (typeof ENFORCEMENT_POLICIES)[number];

export const ENFORCEMENT_POLICY_LABELS: Record<EnforcementPolicy, string> = {
  notify_only: "Notify Only",
  hard_stop: "Hard Stop",
  fallback_model: "Fallback Model",
};

// Input schema for saving budget settings (PUT /budgets).
export const budgetSettingsInputSchema = z
  .object({
    enabled: z.boolean(),
    monthly_limit_usd: z.number().positive().max(1_000_000).nullable(),
    enforcement_policy: z.enum(ENFORCEMENT_POLICIES),
    alert_thresholds: z
      .array(z.number().int().min(1).max(100))
      .min(1)
      .max(10),
    fallback_provider: z.string().trim().min(1).nullable().optional(),
    fallback_model: z.string().trim().min(1).nullable().optional(),
  })
  .refine((c) => !c.enabled || c.monthly_limit_usd != null, {
    message: "Set a monthly budget when budgets are enabled.",
    path: ["monthly_limit_usd"],
  })
  .refine(
    (c) =>
      c.enforcement_policy !== "fallback_model" ||
      (!!c.fallback_provider && !!c.fallback_model),
    {
      message: "Pick a fallback model for the Fallback Model policy.",
      path: ["fallback_model"],
    },
  );

export type BudgetSettingsInput = z.infer<typeof budgetSettingsInputSchema>;

// Settings as returned by GET /budgets (data.settings).
export const budgetSettingsSchema = z.object({
  enabled: z.boolean(),
  monthly_limit_usd: z.number().nullable(),
  enforcement_policy: z.enum(ENFORCEMENT_POLICIES),
  alert_thresholds: z.array(z.number()),
  fallback_provider: z.string().nullable(),
  fallback_model: z.string().nullable(),
});
export type BudgetSettings = z.infer<typeof budgetSettingsSchema>;

export const budgetStatusSchema = z.object({
  periodStart: z.string(),
  spendUsd: z.number(),
  limitUsd: z.number().nullable(),
  remainingUsd: z.number().nullable(),
  usagePercent: z.number().nullable(),
  overBudget: z.boolean(),
  policy: z.enum(ENFORCEMENT_POLICIES),
});
export type BudgetStatus = z.infer<typeof budgetStatusSchema>;

export const budgetActionSchema = z.object({
  id: z.string(),
  period_start: z.string(),
  action: z.string(),
  threshold: z.number().nullable(),
  detail: z.string().nullable(),
  created_at: z.string(),
});
export type BudgetAction = z.infer<typeof budgetActionSchema>;

export const budgetResponseSchema = z.object({
  settings: budgetSettingsSchema,
  status: budgetStatusSchema,
  recentActions: z.array(budgetActionSchema),
});
export type BudgetResponse = z.infer<typeof budgetResponseSchema>;

// Billing history rows, served by the Next API route GET /api/budgets/periods
// (queries Supabase directly, mirroring the request-logs read path).
export const budgetPeriodSchema = z.object({
  period_start: z.string(),
  spend_usd: z.number(),
  over_budget: z.boolean(),
});
export type BudgetPeriod = z.infer<typeof budgetPeriodSchema>;

export const budgetPeriodsResponseSchema = z.object({
  data: z.array(budgetPeriodSchema),
});
