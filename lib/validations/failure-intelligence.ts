import { z } from "zod";

// AI Failure Intelligence, served by GET /api/failures (which proxies the backend
// GET /failures). Deterministic, rule-based failure clusters generated from the same
// request_logs + guardrail_violations data that powers the analytics dashboard —
// see Backend/src/services/failure-intelligence.rules.ts. Numerics may arrive as
// strings, so coerce.

export const failureClusterSchema = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(["info", "warning", "critical"]),
  count: z.coerce.number(),
  delta_pct: z.coerce.number().nullish(),
  trend: z.enum(["up", "down", "flat"]),
  root_cause: z.string(),
  suggested_fix: z.string(),
  top_provider: z.string().nullish(),
  top_model: z.string().nullish(),
  models_affected: z.coerce.number(),
  share_pct: z.coerce.number(),
});
export type FailureCluster = z.infer<typeof failureClusterSchema>;

export const failuresResponseSchema = z.object({
  data: z.array(failureClusterSchema),
});
