import type { HallucinationSettings } from "@/lib/validations/hallucination";

export function headerBadge(settings: HallucinationSettings) {
  if (!settings.enabled) return { label: "Detection inactive" };
  return {
    label: `Sampling ${settings.sampleRate}%`,
    variant: "live" as const,
  };
}
