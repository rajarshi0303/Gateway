import { z } from "zod";

// Mirror of the backend's Hallucination Detection config
// (Backend/src/hallucination/types.ts + org_hallucination_settings). Kept in
// sync by hand — the backend re-validates on PUT /hallucination; this is the
// client-side guard.

// Sampling rate is any whole percentage in [1, 100] — the percent of successful
// responses evaluated by the LLM-as-a-Judge. The DB CHECK (migration 038) and
// the backend schema enforce the same range.
export const MIN_SAMPLE_RATE = 1;
export const MAX_SAMPLE_RATE = 100;

// Preset quick-picks the dashboard offers as chips. The input itself accepts any
// value in range, not just these.
export const SAMPLE_RATE_PRESETS = [1, 5, 10, 25, 50, 100] as const;

export const hallucinationSettingsSchema = z.object({
  enabled: z.boolean(),
  sampleRate: z.number().int().min(MIN_SAMPLE_RATE).max(MAX_SAMPLE_RATE),
});

export type HallucinationSettings = z.infer<typeof hallucinationSettingsSchema>;

// ── Evaluation results (read from request_logs via GET /api/hallucination) ──
// CONFIDENCE SEMANTICS: 0–100, HIGH = trustworthy (the response is factually
// grounded / non-hallucinated). Risk is the inverse.

export const RISK_LEVELS = ["low", "medium", "high"] as const;
export type RiskLevel = (typeof RISK_LEVELS)[number];

export const RISK_LABELS: Record<RiskLevel, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
};

// One evaluated request. Only requests that were sampled and successfully
// judged appear here (hallucination_evaluated_at is not null).
export interface HallucinationEvaluation {
  id: string;
  started_at: string;
  provider: string;
  model: string;
  hallucination_confidence: number;
  hallucination_risk: RiskLevel;
  hallucination_explanation: string | null;
  hallucination_evaluated_at: string;
}

export interface HallucinationStats {
  // Total evaluated requests for the org (all time).
  evaluated: number;
  // Average confidence across evaluated requests, or null when none evaluated.
  avgConfidence: number | null;
  low: number;
  medium: number;
  high: number;
}

export interface HallucinationEvaluationsPage {
  stats: HallucinationStats;
  data: HallucinationEvaluation[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
