import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Ban,
  CheckCircle2,
  Shield,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import { cn } from "@/lib/utils";
import type {
  GuardrailSettings,
  GuardrailViolation,
} from "@/lib/validations/guardrails";

export const RECENT_VIOLATIONS_LIMIT = 10;

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

export function countActiveGuardrails(settings: GuardrailSettings): number {
  const cfg = settings.config;
  let count = 0;
  if (cfg.pii?.action && cfg.pii.action !== "disabled") count++;
  if (cfg.prompt_injection?.action && cfg.prompt_injection.action !== "disabled")
    count++;
  if (cfg.keyword_blocking?.action && cfg.keyword_blocking.action !== "disabled")
    count++;
  if (cfg.max_input_tokens) count++;
  if (cfg.max_cost_per_request) count++;
  return count;
}

function computeViolationStats(rows: GuardrailViolation[]) {
  const now = Date.now();
  const today = rows.filter(
    (r) => now - new Date(r.created_at).getTime() < DAY_MS,
  ).length;
  const week = rows.filter(
    (r) => now - new Date(r.created_at).getTime() < WEEK_MS,
  ).length;
  const blocked = rows.filter((r) => r.action === "block").length;
  return { total: rows.length, today, week, blocked };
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
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400">
            <ShieldAlert className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Turn on the guardrail engine to protect production traffic
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Without enforcement, every request passes through unfiltered — no
              PII screening, injection detection, or cost caps are applied.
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

const MAX_GUARDRAIL_TYPES = 5;

export function GuardrailsOverview({
  settings,
  violations,
}: {
  settings: GuardrailSettings;
  violations: GuardrailViolation[];
}) {
  const active = countActiveGuardrails(settings);
  const { today, week, blocked } = computeViolationStats(violations);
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
        hint={`Rolling 7-day violation count (last ${RECENT_VIOLATIONS_LIMIT} shown below)`}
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
        hint={`Hard blocks in the most recent ${RECENT_VIOLATIONS_LIMIT} violations`}
      />
    </div>
  );
}

const PIPELINE_STEPS = [
  {
    label: "Incoming request",
    detail: "API key auth",
    tone: "neutral" as const,
  },
  {
    label: "Safety layer",
    detail: "PII · injection · keywords · token cap",
    tone: "blue" as const,
  },
  {
    label: "Routing",
    detail: "Rules & goals",
    tone: "neutral" as const,
  },
  {
    label: "Usage & cost",
    detail: "Per-request budget · smart fallback",
    tone: "brand" as const,
  },
  {
    label: "Provider",
    detail: "OpenAI · Anthropic",
    tone: "neutral" as const,
  },
] as const;

const TONE_STYLES = {
  neutral: {
    node: "border-border/70 bg-muted/40 text-muted-foreground",
    label: "text-foreground",
  },
  blue: {
    node: "border-blue-200/70 bg-blue-50/80 text-blue-700 dark:border-blue-800/50 dark:bg-blue-950/30 dark:text-blue-400",
    label: "text-blue-800 dark:text-blue-300",
  },
  brand: {
    node: "border-brand-border/60 bg-brand-subtle/50 text-brand-strong",
    label: "text-brand-strong",
  },
};

export function GuardrailsPipeline() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="border-b border-border/50 bg-muted/20 px-5 py-3.5">
        <p className="text-xs font-semibold text-foreground">
          Enforcement pipeline
        </p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          Where each guardrail runs relative to routing — safety checks always
          precede model selection.
        </p>
      </div>

      <div className="overflow-x-auto px-5 py-5">
        <div className="flex min-w-[640px] items-center gap-1">
          {PIPELINE_STEPS.map((step, i) => {
            const styles = TONE_STYLES[step.tone];
            const isLast = i === PIPELINE_STEPS.length - 1;
            return (
              <div key={step.label} className="flex flex-1 items-center gap-1">
                <div
                  className={cn(
                    "flex min-w-0 flex-1 flex-col gap-1 rounded-xl border px-3 py-2.5 transition-colors",
                    styles.node,
                  )}
                >
                  <span
                    className={cn(
                      "truncate text-[11px] font-semibold",
                      styles.label,
                    )}
                  >
                    {step.label}
                  </span>
                  <span className="truncate text-[10px] leading-snug opacity-80">
                    {step.detail}
                  </span>
                </div>
                {!isLast ? (
                  <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/50" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 bg-muted/10 px-5 py-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="text-[11px] text-muted-foreground">
            Violations are logged without storing matched content
          </span>
        </div>
        <Link
          href="/dashboard/request-logs"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground transition-colors hover:text-brand-strong"
        >
          View request logs
          <ArrowRight className="size-3" />
        </Link>
      </div>
    </div>
  );
}
