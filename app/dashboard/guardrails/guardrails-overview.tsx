import {
  Activity,
  Ban,
  Shield,
  ShieldCheck,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import type {
  GuardrailSettings,
  GuardrailViolationStats,
} from "@/lib/validations/guardrails";

export function countActiveGuardrails(settings: GuardrailSettings): number {
  const cfg = settings.config;
  let count = 0;
  if (cfg.pii?.action && cfg.pii.action !== "disabled") count++;
  if (cfg.prompt_injection?.action && cfg.prompt_injection.action !== "disabled")
    count++;
  if (cfg.keyword_blocking?.action && cfg.keyword_blocking.action !== "disabled")
    count++;
  if (cfg.max_input_tokens) count++;
  if (
    cfg.content_moderation?.action &&
    cfg.content_moderation.action !== "disabled"
  )
    count++;
  if (cfg.custom_regex?.rules?.some((r) => r.enabled)) count++;
  return count;
}

export function headerBadge(settings: GuardrailSettings) {
  const active = countActiveGuardrails(settings);
  if (!settings.enabled) return { label: "Engine inactive" };
  if (active === 0) return { label: "Enabled · no rules active" };
  return {
    label: `${active} active · enforced`,
    variant: "live" as const,
  };
}

const MAX_GUARDRAIL_TYPES = 6;

export function GuardrailsOverview({
  settings,
  stats,
}: {
  settings: GuardrailSettings;
  stats: GuardrailViolationStats;
}) {
  const active = countActiveGuardrails(settings);
  const { today, week, blocked } = stats;
  const engineOn = settings.enabled;

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Active guardrails"
        value={String(active)}
        icon={ShieldCheck}
        size="compact"
        accent={engineOn && active > 0 ? "emerald" : engineOn ? "amber" : "indigo"}
        status={engineOn && active === 0 ? "warning" : "ok"}
        hint="Safety, privacy, and usage rules currently enforced"
        delta={
          engineOn
            ? {
                label: `${active}/${MAX_GUARDRAIL_TYPES}`,
                tone: active > 0 ? "good" : "neutral",
              }
            : undefined
        }
      />
      <StatCard
        label="Violations today"
        value={String(today)}
        icon={Activity}
        size="compact"
        accent="emerald"
        status={today > 10 ? "warning" : "ok"}
        hint="Actions logged in the last 24 hours"
        delta={
          today === 0
            ? { label: "Clear", tone: "good" }
            : week > 0
              ? {
                  label: `${Math.round((today / week) * 100)}% of week`,
                  tone: "neutral",
                }
              : undefined
        }
      />
      <StatCard
        label="This week"
        value={String(week)}
        icon={Shield}
        size="compact"
        accent="violet"
        hint="Rolling 7-day violation count across all API traffic"
      />
      <StatCard
        label="Blocked requests"
        value={String(blocked)}
        icon={Ban}
        size="compact"
        accent={blocked > 0 ? "amber" : "sky"}
        status={blocked > 0 ? "warning" : "ok"}
        hint="Total hard blocks recorded for this organization"
      />
    </div>
  );
}
