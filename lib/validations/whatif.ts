import { z } from "zod";

// What-If Cost Calculator — client/BFF contract for the Cost Governance
// "What-If" tab. Both endpoints are proxied to the backend (GET /whatif,
// GET /whatif/facets); numerics arrive as JSON numbers but are coerced for
// safety. See Backend/documentation/21-whatif-calculator.md.

export const WHATIF_RANGES = ["7d", "30d", "90d", "this_month"] as const;
export type WhatIfRange = (typeof WHATIF_RANGES)[number];

export const WHATIF_RANGE_LABELS: Record<WhatIfRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
  this_month: "This month",
};

// Distinct (feature, models) pairs actually present in the org's logs.
export const whatifFacetSchema = z.object({
  feature: z.string(),
  models: z.array(z.string()).default([]),
});
export type WhatIfFacet = z.infer<typeof whatifFacetSchema>;

export const whatifFacetsResponseSchema = z.object({
  data: z.array(whatifFacetSchema).default([]),
});

export const whatifResultSchema = z.object({
  feature: z.string(),
  currentModel: z.string(),
  targetModel: z.string(),
  baseline: z.coerce.number(),
  counterfactual: z.coerce.number(),
  savings: z.coerce.number(),
  requestCount: z.coerce.number(),
});
export type WhatIfResult = z.infer<typeof whatifResultSchema>;

export const whatifResponseSchema = z.object({
  data: whatifResultSchema,
});
