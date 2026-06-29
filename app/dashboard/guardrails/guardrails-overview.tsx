import {
  Activity,
  Ban,
  Shield,
  ShieldAlert,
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
  return count;
}

export function headerBadge(settings: GuardrailSettings) {
  const active = countActiveGuardrails(settings);
  if (!settings.enabled) return { label: "Engine off" };
  if (active === 0) return { label: "Enabled · no rules active" };
  return {
    label: `${active} active · enforced`,
    variant: "live" as const,
  };
}

export function GuardrailsSetupBanner() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <ShieldAlert className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Turn on the guardrail engine to protect production traffic
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Without enforcement, every request passes through unfiltered — no
              PII screening, injection detection, or token limits are applied.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-2">
          <span className="size-1.5 rounded-full bg-amber-500" />
          <span className="text-xs font-medium text-muted-foreground">
            Engine inactive
          </span>
        </div>
      </div>
    </div>
  );
}

const MAX_GUARDRAIL_TYPES = 4;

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
  const coverageRate = Math.round((active / MAX_GUARDRAIL_TYPES) * 100);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricOverviewCard
        label="Active guardrails"
        value={String(active)}
        icon={ShieldCheck}
        iconClassName={
          engineOn && active > 0
            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : engineOn
              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
        }
        valueClassName={
          engineOn && active === 0
            ? "text-amber-600 dark:text-amber-500"
            : undefined
        }
        progress={engineOn ? coverageRate : undefined}
        progressClassName={
          coverageRate >= 100 ? "bg-emerald-500" : undefined
        }
        hint="Safety, privacy, and usage rules currently enforced"
      />
      <MetricOverviewCard
        label="Violations today"
        value={String(today)}
        icon={Activity}
        iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        valueClassName={
          today === 0 ? "text-emerald-600 dark:text-emerald-500" : undefined
        }
        hint="Actions logged in the last 24 hours"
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
