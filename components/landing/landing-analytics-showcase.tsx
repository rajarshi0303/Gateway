"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  DollarSign,
  Gauge,
  PiggyBank,
  ScrollText,
  TrendingUp,
} from "lucide-react";

import {
  ANALYTICS_SHOWCASE_TABS,
  LANDING_ANCHORS,
  SHOWCASE_BARS,
  SHOWCASE_LOG_ROWS,
  SHOWCASE_METADATA_TAGS,
  SHOWCASE_QUALITY_BREAKDOWN,
  SHOWCASE_STATS,
  type AnalyticsShowcaseTabId,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

const STAT_ICONS = {
  amber: DollarSign,
  sky: Activity,
  emerald: TrendingUp,
  indigo: BarChart3,
} as const;

const SPARKLINE_BAR_HEIGHTS = Array.from({ length: 28 }, (_, i) =>
  Math.round(10 + Math.sin(i * 0.45) * 7 + 6),
);

function BrowserChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="axion-shimmer-top overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-2xl shadow-brand-glow/10">
      <div className="flex items-center gap-2 border-b border-border/60 bg-muted/30 px-4 py-3">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-red-400/80" />
          <span className="size-2.5 rounded-full bg-amber-400/80" />
          <span className="size-2.5 rounded-full bg-emerald-400/80" />
        </div>
        <span className="ml-2 truncate font-mono text-[11px] text-muted-foreground">
          app.axion.dev/analytics
        </span>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </div>
  );
}

function Sparkline({
  className,
  highlightIndex,
}: {
  className?: string;
  highlightIndex?: number;
}) {
  return (
    <div className={cn("flex items-end gap-0.5", className)}>
      {Array.from({ length: 28 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "flex-1 rounded-sm bg-chart-line/50 transition-colors duration-300",
            i === highlightIndex && "bg-chart-error/80",
            i > 20 && i !== highlightIndex && "bg-brand/40",
          )}
          style={{ height: `${SPARKLINE_BAR_HEIGHTS[i]}px` }}
        />
      ))}
    </div>
  );
}

function MetadataChips() {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SHOWCASE_METADATA_TAGS.map((tag) => (
        <span
          key={tag.key}
          className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
        >
          <span className="text-foreground/70">{tag.key}</span>
          <span className="text-muted-foreground/50">=</span>
          <span>{tag.value}</span>
        </span>
      ))}
    </div>
  );
}

function ObservabilityPanel() {
  return (
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {SHOWCASE_STATS.map((stat) => {
          const Icon = STAT_ICONS[stat.accent];
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-border/60 bg-background/60 p-3.5 transition-colors hover:border-brand-border/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </span>
                <Icon className="size-3.5 text-brand-strong dark:text-brand" />
              </div>
              <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-foreground">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {stat.hint}
              </p>
            </div>
          );
        })}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border border-border/60 bg-background/60 p-4">
          <p className="text-xs font-semibold text-foreground">
            Request volume
          </p>
          <Sparkline className="mt-4 h-16" />
        </div>
        <div className="rounded-xl border border-border/60 bg-background/60 p-4">
          <p className="text-xs font-semibold text-foreground">
            Metadata filters
          </p>
          <div className="mt-3">
            <MetadataChips />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Slice every chart by env, feature, and customer_user_id.
          </p>
        </div>
      </div>
    </div>
  );
}

function RequestAnalyticsPanel() {
  return (
    <div className="grid gap-3 lg:grid-cols-5">
      <div className="rounded-xl border border-border/60 bg-background/60 p-4 lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-foreground">
            Latency (p95)
          </p>
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
            Within SLO
          </span>
        </div>
        <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
          840ms
        </p>
        <Sparkline className="mt-4 h-20" />
      </div>
      <div className="flex flex-col gap-3 lg:col-span-2">
        <div className="rounded-xl border border-border/60 bg-background/60 p-4">
          <p className="text-xs font-semibold text-foreground">Failure rate</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            0.3%
          </p>
          <Sparkline className="mt-3 h-10" highlightIndex={18} />
        </div>
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-3.5 text-amber-600 dark:text-amber-400" />
            <p className="text-xs font-semibold text-foreground">
              Rate-limit events
            </p>
          </div>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            12
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            OpenAI · last 24h
          </p>
        </div>
      </div>
    </div>
  );
}

function CostAnalyticsPanel() {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-foreground">
            Cost by feature
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Per-request USD returned on every gateway response
          </p>
        </div>
        <MetadataChips />
      </div>
      <div className="rounded-xl border border-border/60 bg-background/60 p-4">
        <div className="flex h-36 items-end gap-2 sm:gap-3">
          {SHOWCASE_BARS.map((bar) => (
            <div
              key={bar.label}
              className="group flex flex-1 flex-col items-center gap-2"
            >
              <div
                className="w-full rounded-t-md bg-linear-to-t from-brand-strong to-brand transition-transform duration-300 group-hover:scale-y-105"
                style={{
                  height: `${bar.value * 2.4}px`,
                  transformOrigin: "bottom",
                }}
              />
              <span className="truncate text-[10px] text-muted-foreground">
                {bar.label}
              </span>
              <span className="text-[10px] font-medium tabular-nums text-foreground/80 opacity-0 transition-opacity group-hover:opacity-100">
                ${((bar.value / 100) * 540).toFixed(0)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Avg cost / request", value: "$0.0266" },
          { label: "Failed spend", value: "$42.10" },
          { label: "Total (7d)", value: "$1,284" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border/60 bg-background/60 px-4 py-3"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function QualityScorePanel() {
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="flex flex-col items-center justify-center rounded-xl border border-brand-border/40 bg-brand-subtle/20 p-6 lg:col-span-2">
        <div className="relative flex size-28 items-center justify-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              className="text-border/60"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="currentColor"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${87 * 2.64} 264`}
              className="text-brand-strong dark:text-brand"
            />
          </svg>
          <div className="text-center">
            <p className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">
              87
            </p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Org score
            </p>
          </div>
        </div>
        <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
          Reliability, latency, and trustworthiness — by provider, model, and
          feature.
        </p>
      </div>
      <div className="space-y-2.5 lg:col-span-3">
        {SHOWCASE_QUALITY_BREAKDOWN.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-border/60 bg-background/60 px-3 py-2.5"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="truncate font-mono text-[11px] text-muted-foreground">
                {item.label}
              </span>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
                {item.score}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted/60">
              <div
                className="h-full rounded-full bg-linear-to-r from-brand to-brand-strong transition-all duration-500"
                style={{ width: `${item.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CostGovernancePanel() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Monthly budget", value: "$2,500", hint: "March 2026" },
          { label: "Spend to date", value: "$1,842", hint: "73.7% used" },
          { label: "Alert threshold", value: "80%", hint: "Email at 90%" },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-border/60 bg-background/60 px-4 py-3"
          >
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
              {item.value}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {item.hint}
            </p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-border/60 bg-background/60 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-foreground">
            Budget utilization
          </p>
          <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
            Approaching limit
          </span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted/60">
          <div className="h-full w-[73.7%] rounded-full bg-linear-to-r from-brand to-amber-500" />
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Over-budget behavior: hard stop with fallback model when limit is
          reached.
        </p>
      </div>
    </div>
  );
}

function CostForecastingPanel() {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border/60 bg-background/60 p-4">
          <p className="text-xs font-semibold text-foreground">
            Projected end-of-month
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
            $2,418
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Based on 14-day run rate
          </p>
        </div>
        <div className="rounded-xl border border-border/60 bg-background/60 p-4">
          <p className="text-xs font-semibold text-foreground">
            vs. budget
          </p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            −$82 over
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            Trend-adjusted forecast
          </p>
        </div>
      </div>
      <div className="rounded-xl border border-border/60 bg-background/60 p-4">
        <p className="text-xs font-semibold text-foreground">Spend forecast</p>
        <Sparkline className="mt-4 h-24" />
        <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-brand" />
            Actual
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-chart-line/60" />
            Projected
          </span>
        </div>
      </div>
    </div>
  );
}

function CostAnomalyPanel() {
  return (
    <div className="space-y-3">
      {[
        {
          feature: "support-bot",
          delta: "+340%",
          amount: "$186",
          severity: "critical" as const,
        },
        {
          feature: "onboarding",
          delta: "+42%",
          amount: "$28",
          severity: "warning" as const,
        },
      ].map((anomaly) => (
        <div
          key={anomaly.feature}
          className={cn(
            "rounded-xl border bg-background/60 p-4 transition-colors hover:bg-background/80",
            anomaly.severity === "critical"
              ? "border-red-500/25"
              : "border-amber-500/25",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-xs font-medium text-foreground">
                {anomaly.feature}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Unusual spend vs. 7-day baseline
              </p>
            </div>
            <div className="text-right">
              <p
                className={cn(
                  "text-sm font-semibold tabular-nums",
                  anomaly.severity === "critical"
                    ? "text-red-600 dark:text-red-400"
                    : "text-amber-600 dark:text-amber-400",
                )}
              >
                {anomaly.delta}
              </p>
              <p className="text-[11px] tabular-nums text-muted-foreground">
                {anomaly.amount} today
              </p>
            </div>
          </div>
        </div>
      ))}
      <div className="rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-3.5 text-amber-600 dark:text-amber-400" />
          <p className="text-[11px] text-muted-foreground">
            Daily job detects spend spikes by feature, provider, and model.
          </p>
        </div>
      </div>
    </div>
  );
}

function RequestLogsPanel() {
  const statusStyles = {
    ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    error: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
    rate_limited:
      "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  } as const;

  const statusLabels = {
    ok: "200",
    error: "502",
    rate_limited: "429",
  } as const;

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-background/60">
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,0.5fr)] gap-2 border-b border-border/60 bg-muted/20 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span>Time</span>
        <span>Model</span>
        <span>Feature</span>
        <span>Cost</span>
        <span>Latency</span>
        <span>Status</span>
      </div>
      <div className="divide-y divide-border/50">
        {SHOWCASE_LOG_ROWS.map((row) => (
          <div
            key={`${row.time}-${row.feature}`}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,0.5fr)] gap-2 px-3 py-2.5 text-[11px] transition-colors hover:bg-muted/20"
          >
            <span className="font-mono tabular-nums text-muted-foreground">
              {row.time}
            </span>
            <span className="truncate font-mono text-foreground/90">
              {row.model}
            </span>
            <span className="truncate text-muted-foreground">{row.feature}</span>
            <span className="font-medium tabular-nums text-foreground">
              {row.cost}
            </span>
            <span className="tabular-nums text-muted-foreground">
              {row.latency}
            </span>
            <span>
              <span
                className={cn(
                  "inline-flex rounded px-1.5 py-0.5 font-mono text-[10px] font-medium",
                  statusStyles[row.status],
                )}
              >
                {statusLabels[row.status]}
              </span>
            </span>
          </div>
        ))}
      </div>
      <div className="border-t border-border/60 bg-muted/15 px-3 py-2">
        <p className="text-[10px] text-muted-foreground">
          Every row includes env, feature, and customer_user_id metadata.
        </p>
      </div>
    </div>
  );
}

const PANELS: Record<AnalyticsShowcaseTabId, React.ComponentType> = {
  observability: ObservabilityPanel,
  "request-analytics": RequestAnalyticsPanel,
  "cost-analytics": CostAnalyticsPanel,
  "quality-score": QualityScorePanel,
  "request-logs": RequestLogsPanel,
  "cost-governance": CostGovernancePanel,
  "cost-forecasting": CostForecastingPanel,
  "cost-anomaly": CostAnomalyPanel,
};

const ANALYTICS_NAV_GROUPS = [
  {
    label: "Observability",
    tabIds: [
      "observability",
      "request-analytics",
      "cost-analytics",
      "quality-score",
      "request-logs",
    ] as const satisfies readonly AnalyticsShowcaseTabId[],
  },
  {
    label: "Cost control",
    tabIds: [
      "cost-governance",
      "cost-forecasting",
      "cost-anomaly",
    ] as const satisfies readonly AnalyticsShowcaseTabId[],
  },
] as const;

export function LandingAnalyticsShowcase() {
  const [activeTab, setActiveTab] = useState<AnalyticsShowcaseTabId>(
    "observability",
  );
  const ActivePanel = PANELS[activeTab];

  return (
    <section
      id={LANDING_ANCHORS.analytics}
      className="landing-section border-y border-border/50 bg-linear-to-b from-background via-brand-subtle/10 to-background py-14 dark:via-brand-subtle/5 sm:py-20"
      aria-labelledby="analytics-heading"
    >
      <div className="landing-container">
        <LandingReveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Analytics
            </p>
            <h2
              id="analytics-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Production observability,{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                built in
              </span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Request logs, latency and failure analytics, metadata tagging, and
              per-request cost in USD — plus budgets, forecasting, and anomaly
              detection to keep spend under control.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-12 lg:grid lg:grid-cols-[minmax(0,17rem)_1fr] lg:items-start lg:gap-8 xl:gap-10">
          <LandingReveal delay={80}>
            <nav
              className="flex flex-col gap-4"
              aria-label="Analytics capabilities"
            >
              {ANALYTICS_NAV_GROUPS.map((group) => (
                <div key={group.label} className="flex flex-col gap-1.5">
                  <p className="px-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/80">
                    {group.label}
                  </p>
                  {group.tabIds.map((tabId) => {
                    const tab = ANALYTICS_SHOWCASE_TABS.find(
                      (item) => item.id === tabId,
                    );
                    if (!tab) return null;
                    const isActive = activeTab === tab.id;
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          "group axion-card relative overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all duration-200",
                          isActive
                            ? "border-brand-border/60 bg-brand-subtle/30 shadow-[0_0_24px_-12px_var(--brand-glow)]"
                            : "border-border/50 bg-card/50 hover:border-brand-border/40 hover:bg-card/70",
                        )}
                      >
                        {isActive ? (
                          <div
                            className="pointer-events-none absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand"
                            aria-hidden
                          />
                        ) : null}
                        <div className="flex items-start gap-3">
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors",
                              isActive
                                ? "bg-brand-subtle text-brand-strong ring-brand-border/40 dark:text-brand"
                                : "bg-muted/40 text-muted-foreground ring-border/50 group-hover:text-foreground",
                            )}
                          >
                            <Icon className="size-4" aria-hidden />
                          </span>
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "text-sm font-semibold tracking-tight transition-colors",
                                isActive
                                  ? "text-foreground"
                                  : "text-foreground/90",
                              )}
                            >
                              {tab.label}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                              {tab.description}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </LandingReveal>

          <LandingReveal delay={120}>
            <BrowserChrome>
              <div
                key={activeTab}
                className="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none"
              >
                <ActivePanel />
              </div>
            </BrowserChrome>
          </LandingReveal>
        </div>

        <LandingReveal delay={160} className="mt-8">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center text-[11px] font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Gauge className="size-3.5 text-brand-strong dark:text-brand" />
              Latency &amp; failure tracking
            </span>
            <span className="hidden h-3 w-px bg-border/60 sm:block" aria-hidden />
            <span className="inline-flex items-center gap-1.5">
              <ScrollText className="size-3.5 text-brand-strong dark:text-brand" />
              Full request logs
            </span>
            <span className="hidden h-3 w-px bg-border/60 sm:block" aria-hidden />
            <span className="inline-flex items-center gap-1.5">
              <PiggyBank className="size-3.5 text-brand-strong dark:text-brand" />
              Budgets &amp; anomaly alerts
            </span>
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}

/** @deprecated Use LandingAnalyticsShowcase */
export const LandingDashboardShowcase = LandingAnalyticsShowcase;
