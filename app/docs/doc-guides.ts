import type { FeatureGuide } from "./feature-overview";

/**
 * Overview cards (What it is / What it does / How to use) only for pages where
 * the feature needs a conceptual intro. Simple pages — setup steps, code
 * samples, and reference tables — omit an entry here and render content only.
 */
export const FEATURE_GUIDES: Record<string, FeatureGuide> = {};
