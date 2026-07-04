import { z } from "zod";

// Mirror of the backend's Organization AI Quality Score response
// (Backend/src/routes/org-quality.route.ts, GET /quality). Kept in sync by
// hand. The backend rolls up the existing per-response Response Score
// (request_logs.response_score) into org/model/provider/feature-tag rollups
// over three trailing windows (Today = rolling 24h, 7 days, 30 days), each
// alongside the immediately preceding equal-length period for a trend delta.

// A single window's score. `insufficientData` is a read-time gate applied by
// the backend (scoredCount below its configured minimum) — the UI should
// show a "not enough data" state rather than presenting a misleadingly
// confident number.
export const qualityWindowSchema = z.object({
  score: z.number().nullable(),
  scoredCount: z.number().int().nonnegative(),
  sampleCount: z.number().int().nonnegative(),
  prevScore: z.number().nullable(),
  delta: z.number().nullable(),
  insufficientData: z.boolean(),
});

export type QualityWindow = z.infer<typeof qualityWindowSchema>;

// The same window shape, computed three ways.
export const qualityWindowSetSchema = z.object({
  today: qualityWindowSchema,
  sevenDay: qualityWindowSchema,
  thirtyDay: qualityWindowSchema,
});

export type QualityWindowSet = z.infer<typeof qualityWindowSetSchema>;

export const qualityDimensionRowSchema = qualityWindowSetSchema.extend({
  dimensionValue: z.string(),
});

export type QualityDimensionRow = z.infer<typeof qualityDimensionRowSchema>;

export const qualityScoresSchema = z.object({
  org: qualityWindowSetSchema,
  byModel: z.array(qualityDimensionRowSchema).default([]),
  byProvider: z.array(qualityDimensionRowSchema).default([]),
  byFeature: z.array(qualityDimensionRowSchema).default([]),
  computedAt: z.string().nullable(),
});

export type QualityScores = z.infer<typeof qualityScoresSchema>;

export const qualityResponseSchema = z.object({
  data: qualityScoresSchema,
});

export const QUALITY_WINDOW_KEYS = ["today", "sevenDay", "thirtyDay"] as const;
export type QualityWindowKey = (typeof QUALITY_WINDOW_KEYS)[number];

export const QUALITY_WINDOW_LABELS: Record<QualityWindowKey, string> = {
  today: "Today",
  sevenDay: "Last 7 Days",
  thirtyDay: "Last 30 Days",
};

const EMPTY_WINDOW: QualityWindow = {
  score: null,
  scoredCount: 0,
  sampleCount: 0,
  prevScore: null,
  delta: null,
  insufficientData: true,
};

// Fallback shown when the backend call fails or returns an unexpected shape —
// reads identically to a brand-new org with no traffic yet, never an error.
export const EMPTY_QUALITY_SCORES: QualityScores = {
  org: { today: EMPTY_WINDOW, sevenDay: EMPTY_WINDOW, thirtyDay: EMPTY_WINDOW },
  byModel: [],
  byProvider: [],
  byFeature: [],
  computedAt: null,
};
