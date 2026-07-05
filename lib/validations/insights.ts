import { z } from "zod";

// AI Cost Insights, served by GET /api/insights (which proxies the backend
// GET /insights). Deterministic, rule-based insights generated from the same
// request_logs data that powers the analytics dashboard — see
// Backend/src/services/insights.rules.ts. Numerics may arrive as strings, so coerce.

export const insightSchema = z.object({
  id: z.string(),
  kind: z.enum(["trend", "comparison", "top_spender", "anomaly", "optimization"]),
  severity: z.enum(["info", "warning", "critical"]),
  title: z.string(),
  body: z.string(),
  dimension: z.enum(["model", "provider", "feature"]).nullish(),
  metric: z.coerce.number().nullish(),
  delta_pct: z.coerce.number().nullish(),
});
export type Insight = z.infer<typeof insightSchema>;

export const insightsResponseSchema = z.object({
  data: z.array(insightSchema),
});
