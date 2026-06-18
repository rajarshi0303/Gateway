import { z } from "zod";

// Cost-forecast snapshot, served by GET /api/budgets/forecast (direct Supabase
// read of the most recent cost_forecasts row, mirroring the budget-periods path).
// Written daily by the backend forecast sweep (Backend/src/services/cost-forecast.service.ts).
// Numerics arrive from PostgREST as strings, so coerce.

export const forecastProviderItemSchema = z.object({
  provider: z.string(),
  spend_to_date: z.coerce.number(),
  projected_chosen: z.coerce.number(),
});
export type ForecastProviderItem = z.infer<typeof forecastProviderItemSchema>;

export const forecastModelItemSchema = z.object({
  model: z.string(),
  spend_to_date: z.coerce.number(),
  projected_chosen: z.coerce.number(),
});
export type ForecastModelItem = z.infer<typeof forecastModelItemSchema>;

export const forecastSnapshotSchema = z.object({
  snapshot_date: z.string(),
  period_start: z.string(),
  spend_to_date: z.coerce.number(),
  projected_eom_runrate: z.coerce.number().nullable(),
  projected_eom_trend: z.coerce.number().nullable(),
  projected_eom_chosen: z.coerce.number().nullable(),
  daily_avg: z.coerce.number().nullable(),
  method: z.string().nullable(),
  confidence: z.string().nullable(),
  monthly_limit_usd: z.coerce.number().nullable(),
  projected_pct_of_budget: z.coerce.number().nullable(),
  projected_overage_usd: z.coerce.number().nullable(),
  forecast_cross_dates: z.record(z.string(), z.string()).default({}),
  breakdown: z
    .object({
      by_provider: z.array(forecastProviderItemSchema).default([]),
      by_model: z.array(forecastModelItemSchema).default([]),
    })
    .default({ by_provider: [], by_model: [] }),
});
export type ForecastSnapshot = z.infer<typeof forecastSnapshotSchema>;

export const forecastResponseSchema = z.object({
  data: forecastSnapshotSchema.nullable(),
});
