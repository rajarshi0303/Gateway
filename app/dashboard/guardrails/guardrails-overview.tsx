import {
  AlertTriangle,
  Ban,
  Shield,
  ShieldCheck,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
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
  const activePct = (active / MAX_GUARDRAIL_TYPES) * 100;
  const todayPctOfWeek = week > 0 ? (today / week) * 100 : 0;
  const violationsElevated = today > 10;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricOverviewCard
        label="Active guardrails"
        value={String(active)}
        icon={ShieldCheck}
        iconClassName={
          !engineOn
            ? "bg-muted/60 text-muted-foreground"
            : active > 0
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
        }
        valueClassName={
          engineOn && active === 0
            ? "text-amber-600 dark:text-amber-500"
            : undefined
        }
        progress={engineOn ? activePct : undefined}
        progressClassName={
          active > 0 ? "bg-emerald-500" : engineOn ? "bg-amber-500" : undefined
        }
        hint={
          engineOn
            ? `${active}/${MAX_GUARDRAIL_TYPES} rule types · Safety, privacy, and usage rules enforced`
            : "Engine inactive — enable to enforce rules"
        }
      />
      <MetricOverviewCard
        label="Violations today"
        value={String(today)}
        icon={AlertTriangle}
        iconClassName={
          violationsElevated
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : today > 0
              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        }
        valueClassName={
          violationsElevated ? "text-amber-600 dark:text-amber-500" : undefined
        }
        progress={week > 0 && today > 0 ? todayPctOfWeek : undefined}
        progressClassName={violationsElevated ? "bg-amber-500" : "bg-brand"}
        hint={
          today === 0
            ? "Clear · Actions logged in the last 24 hours"
            : week > 0
              ? `${Math.round(todayPctOfWeek)}% of week · Last 24 hours`
              : "Actions logged in the last 24 hours"
        }
      />
      <MetricOverviewCard
        label="This week"
        value={String(week)}
        icon={Shield}
        iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
        hint="Rolling 7-day violation count across all API traffic"
      />
      <MetricOverviewCard
        label="Blocked requests"
        value={String(blocked)}
        icon={Ban}
        iconClassName={
          blocked > 0
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : "bg-sky-500/10 text-sky-600 dark:text-sky-400"
        }
        valueClassName={
          blocked > 0 ? "text-amber-600 dark:text-amber-500" : undefined
        }
        hint="Total hard blocks recorded for this organization"
      />
    </div>
  );
}
