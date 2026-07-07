import { z } from "zod";

// Prompt Analytics, served by GET /api/prompt-analytics (which proxies the
// backend GET /prompt-analytics). Computed from request_logs metadata tags
// (prompt_name / prompt_version). Numerics may arrive as strings, so coerce.
//
// Note: `.nullable()` short-circuits null BEFORE the coercion runs, so a null
// metric stays null (rendered as "N/A"/"—") instead of being coerced to 0.

const num = z.coerce.number();
const numOrNull = z.coerce.number().nullable();

export const promptTrendSchema = z.enum(["up", "down", "flat", "new"]);
export type PromptTrend = z.infer<typeof promptTrendSchema>;

// Shared metric fields for both prompt- and version-keyed rows.
const promptMetricFields = {
  usage: num, // request count this window
  trend: promptTrendSchema, // usage direction vs previous equal-length window
  trend_pct: numOrNull, // usage % change (null when no prior baseline / trend="new")
  avg_cost: numOrNull, // USD per request, over priced rows
  total_cost: num, // USD this window
  avg_latency_ms: numOrNull, // integer ms
  quality_score: numOrNull, // 0–100 (avg response_score); null when unscored
  success_rate: numOrNull, // percent 0–100
  failure_rate: numOrNull, // percent 0–100
  hallucination_rate: numOrNull, // percent 0–100, over evaluated rows
  evaluated_count: num, // rows with a hallucination verdict (the rate denominator)
};

export const promptMetricsSchema = z.object({
  name: z.string(),
  ...promptMetricFields,
});
export type PromptMetrics = z.infer<typeof promptMetricsSchema>;

export const promptVersionMetricsSchema = z.object({
  version: z.string(),
  ...promptMetricFields,
});
export type PromptVersionMetrics = z.infer<typeof promptVersionMetricsSchema>;

export const promptAnalyticsSchema = z.object({
  range: z.enum(["24h", "7d", "30d", "90d"]),
  window: z.object({
    from: z.string(),
    to: z.string(),
    prev_from: z.string(),
    span_secs: num,
  }),
  totals: z.object({
    requests: num,
    requests_prev: num,
    tagged: num, // requests carrying a prompt_name
    untagged: num, // requests without one
    coverage_pct: numOrNull, // tagged / requests, percent
  }),
  prompts: z.array(promptMetricsSchema), // full table, ranked by usage desc (up to 50)
  top_prompts: z.array(promptMetricsSchema),
  slowest_prompts: z.array(promptMetricsSchema),
  most_expensive_prompts: z.array(promptMetricsSchema),
  highest_failure_prompts: z.array(promptMetricsSchema),
  highest_hallucination_prompts: z.array(promptMetricsSchema),
  versions: z.array(promptVersionMetricsSchema), // empty unless prompt_name was passed
});
export type PromptAnalytics = z.infer<typeof promptAnalyticsSchema>;

export const promptAnalyticsResponseSchema = z.object({
  data: promptAnalyticsSchema,
});
