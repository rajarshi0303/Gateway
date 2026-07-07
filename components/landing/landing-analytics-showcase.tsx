"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  ChevronRight,
  DollarSign,
  Gauge,
  Layers,
  Lightbulb,
  Minus,
  PiggyBank,
  ScrollText,
  Search,
  ShieldAlert,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
  Trophy,
  TriangleAlert,
} from "lucide-react";

import {
  ANALYTICS_SHOWCASE_TABS,
  LANDING_ANCHORS,
  SHOWCASE_BARS,
  SHOWCASE_COST_INSIGHTS,
  SHOWCASE_FAILURE_CLUSTERS,
  SHOWCASE_LOG_ROWS,
  SHOWCASE_METADATA_TAGS,
  SHOWCASE_PROMPT_LEADERBOARDS,
  SHOWCASE_PROMPT_ROWS,
  SHOWCASE_QUALITY_BREAKDOWN,
  SHOWCASE_STATS,
  type AnalyticsShowcaseTabId,
  type ShowcaseCostInsight,
  type ShowcaseFailureCluster,
  type ShowcasePromptTrend,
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

function BrowserChrome({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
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
      <div className="border-b border-border/50 bg-muted/15 px-4 py-3 sm:px-5">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <div className="flex min-h-88 flex-col overflow-y-auto p-4 sm:min-h-96 sm:p-5">
        {children}
      </div>
    </div>
  );
}

const STAT_ICON_STYLES = {
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400 ring-sky-500/20",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
  indigo: "bg-brand-subtle text-brand-strong ring-brand-border/30 dark:text-brand",
} as const;

function PanelCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-background/60 p-4 backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

function PanelLabel({
  title,
  hint,
  badge,
}: {
  title: string;
  hint?: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <div>
        <p className="text-xs font-semibold text-foreground">{title}</p>
        {hint ? (
          <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      {badge}
    </div>
  );
}

function TrendPill({
  value,
  positive,
}: {
  value: string;
  positive?: boolean;
}) {
  const Icon = positive ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums",
        positive
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-red-500/10 text-red-600 dark:text-red-400",
      )}
    >
      <Icon className="size-3" aria-hidden />
      {value}
    </span>
  );
}

function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: "ok" | "warn" | "error" | "neutral";
}) {
  const styles = {
    ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    warn: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    error: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
    neutral: "border-border/60 bg-muted/40 text-muted-foreground",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-[10px] font-medium",
        styles[tone],
      )}
    >
      {label}
    </span>
  );
}

function Sparkline({
  className,
  highlightIndex,
  variant = "bar",
}: {
  className?: string;
  highlightIndex?: number;
  variant?: "bar" | "area";
}) {
  if (variant === "area") {
    const points = SPARKLINE_BAR_HEIGHTS.map((h, i) => `${(i / 27) * 100},${40 - h * 0.35}`).join(" ");
    return (
      <svg className={cn("w-full text-brand", className)} viewBox="0 0 100 40" preserveAspectRatio="none">
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="opacity-80"
        />
        <polyline
          fill="currentColor"
          fillOpacity="0.12"
          stroke="none"
          points={`0,40 ${points} 100,40`}
        />
      </svg>
    );
  }

  return (
    <div className={cn("flex items-end gap-0.5", className)}>
      {SPARKLINE_BAR_HEIGHTS.map((height, i) => (
        <div
          key={i}
          className={cn(
            "flex-1 rounded-sm transition-colors duration-300",
            i === highlightIndex
              ? "bg-chart-error/80"
              : i > 20
                ? "bg-brand/45"
                : "bg-chart-line/50",
          )}
          style={{ height: `${height}px` }}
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

function FilterToolbar() {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
      <span className="inline-flex items-center gap-1.5 rounded-md bg-background/80 px-2 py-1 text-[10px] font-medium text-foreground">
        Last 7 days
      </span>
      <MetadataChips />
    </div>
  );
}

const INSIGHT_KIND_ICON = {
  trend: TrendingUp,
  comparison: ArrowLeftRight,
  top_spender: Trophy,
  anomaly: TriangleAlert,
  optimization: Lightbulb,
} as const;

const INSIGHT_SEVERITY_CARD = {
  info: "border-border/60",
  warning: "border-amber-300/60 dark:border-amber-900/50",
  critical: "border-red-300/60 dark:border-red-900/50",
} as const;

const INSIGHT_SEVERITY_ICON = {
  info: "bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  critical: "bg-red-500/10 text-red-600 dark:text-red-400",
} as const;

const CLUSTER_SEVERITY_CARD = INSIGHT_SEVERITY_CARD;
const CLUSTER_SEVERITY_ICON = INSIGHT_SEVERITY_ICON;

const CLUSTER_SEVERITY_PILL = {
  info: "bg-muted text-muted-foreground",
  warning:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-1 ring-amber-300/40",
  critical: "bg-red-500/10 text-red-700 dark:text-red-400 ring-1 ring-red-300/40",
} as const;

function ShowcaseInsightCard({ insight }: { insight: ShowcaseCostInsight }) {
  const Icon = INSIGHT_KIND_ICON[insight.kind];
  return (
    <PanelCard
      className={cn("p-3.5", INSIGHT_SEVERITY_CARD[insight.severity])}
    >
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md",
            INSIGHT_SEVERITY_ICON[insight.severity],
          )}
        >
          <Icon className="size-3" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold leading-snug text-foreground">
            {insight.title}
          </p>
          <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">
            {insight.body}
          </p>
        </div>
      </div>
    </PanelCard>
  );
}

function ShowcaseClusterTrend({
  cluster,
}: {
  cluster: ShowcaseFailureCluster;
}) {
  if (cluster.trend === "flat" || cluster.delta_pct == null) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
        <Minus className="size-2.5" aria-hidden />
        flat
      </span>
    );
  }
  const up = cluster.trend === "up";
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[10px] font-medium",
        up
          ? "text-red-600 dark:text-red-400"
          : "text-emerald-600 dark:text-emerald-400",
      )}
    >
      <Icon className="size-2.5" aria-hidden />
      {Math.abs(cluster.delta_pct)}%
    </span>
  );
}

function ShowcaseClusterCard({ cluster }: { cluster: ShowcaseFailureCluster }) {
  const affected = cluster.top_model
    ? `${cluster.top_provider ?? "—"} · ${cluster.top_model}`
    : cluster.top_provider;
  const extraModels =
    cluster.models_affected > 1 ? cluster.models_affected - 1 : 0;

  return (
    <PanelCard
      className={cn("p-3.5", CLUSTER_SEVERITY_CARD[cluster.severity])}
    >
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md",
            CLUSTER_SEVERITY_ICON[cluster.severity],
          )}
        >
          {cluster.severity === "critical" ? (
            <ShieldAlert className="size-3" aria-hidden />
          ) : (
            <TriangleAlert className="size-3" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-[11px] font-semibold text-foreground">
              {cluster.title}
            </p>
            <span
              className={cn(
                "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wide",
                CLUSTER_SEVERITY_PILL[cluster.severity],
              )}
            >
              {cluster.severity}
            </span>
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg font-semibold tabular-nums text-foreground">
              {cluster.count}
            </span>
            <span className="text-[10px] text-muted-foreground">failures</span>
            <ShowcaseClusterTrend cluster={cluster} />
          </div>
          {affected ? (
            <p className="mt-0.5 truncate text-[10px] text-muted-foreground">
              {affected}
              {extraModels > 0
                ? ` (+${extraModels} model${extraModels === 1 ? "" : "s"})`
                : ""}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-2.5 grid gap-1 border-t border-border/60 pt-2.5 text-[10px]">
        <p>
          <span className="font-medium text-foreground">Root cause: </span>
          <span className="text-muted-foreground">{cluster.root_cause}</span>
        </p>
        <p className="flex items-start gap-1">
          <ArrowRight
            className="mt-0.5 size-2.5 shrink-0 text-brand-strong"
            aria-hidden
          />
          <span>
            <span className="font-medium text-foreground">Suggested fix: </span>
            <span className="text-muted-foreground">{cluster.suggested_fix}</span>
          </span>
        </p>
      </div>
    </PanelCard>
  );
}

function IntelligenceSectionHeader({
  title,
  hint,
}: {
  title: string;
  hint: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Sparkles className="size-3.5 text-brand-strong dark:text-brand" aria-hidden />
      <div>
        <p className="text-[11px] font-semibold text-foreground">{title}</p>
        <p className="text-[10px] text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function ObservabilityPanel() {
  return (
    <div className="flex h-full flex-col gap-4">
      <FilterToolbar />
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {SHOWCASE_STATS.map((stat) => {
          const Icon = STAT_ICONS[stat.accent];
          return (
            <PanelCard key={stat.label} className="p-3.5 transition-colors hover:border-brand-border/40">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-lg ring-1",
                    STAT_ICON_STYLES[stat.accent],
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {stat.label}
                </span>
              </div>
              <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">{stat.hint}</p>
            </PanelCard>
          );
        })}
      </div>
      <div className="grid flex-1 gap-3 lg:grid-cols-3">
        <PanelCard className="lg:col-span-2">
          <PanelLabel
            title="Request volume"
            hint="48.2k total · +12% vs prior period"
            badge={<TrendPill value="+12%" positive />}
          />
          <Sparkline variant="area" className="h-20" />
          <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-muted-foreground">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
              <span key={day}>{day}</span>
            ))}
          </div>
        </PanelCard>
        <PanelCard>
          <PanelLabel title="Health snapshot" hint="Across all providers" />
          <div className="space-y-2.5">
            {[
              { label: "Success rate", value: "99.7%", tone: "ok" as const },
              { label: "Cache hits", value: "18%", tone: "neutral" as const },
              { label: "Active features", value: "12", tone: "neutral" as const },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/15 px-3 py-2"
              >
                <span className="text-[11px] text-muted-foreground">{item.label}</span>
                <StatusBadge label={item.value} tone={item.tone} />
              </div>
            ))}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}

function RequestAnalyticsPanel() {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="grid gap-3 lg:grid-cols-3">
        {[
          { label: "P50", value: "412ms", delta: "−8%" },
          { label: "P95", value: "840ms", delta: "Within SLO", ok: true },
          { label: "P99", value: "1.4s", delta: "+3%" },
        ].map((item) => (
          <PanelCard key={item.label}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Latency {item.label}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {item.value}
            </p>
            <p
              className={cn(
                "mt-0.5 text-[11px] font-medium",
                item.ok
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              {item.delta}
            </p>
          </PanelCard>
        ))}
      </div>
      <div className="grid flex-1 gap-3 lg:grid-cols-5">
        <PanelCard className="lg:col-span-3">
          <PanelLabel
            title="Latency trend"
            hint="Rolling 7-day window"
            badge={<StatusBadge label="Within SLO" tone="ok" />}
          />
          <Sparkline variant="area" className="h-24" />
        </PanelCard>
        <div className="flex flex-col gap-3 lg:col-span-2">
          <PanelCard className="flex-1">
            <PanelLabel title="Failure rate" hint="0.3% · 142 errors" />
            <Sparkline className="h-12" highlightIndex={18} />
            <div className="mt-3 space-y-1.5">
              {[
                { provider: "OpenAI", rate: "0.2%" },
                { provider: "Anthropic", rate: "0.1%" },
              ].map((row) => (
                <div
                  key={row.provider}
                  className="flex justify-between text-[11px]"
                >
                  <span className="text-muted-foreground">{row.provider}</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {row.rate}
                  </span>
                </div>
              ))}
            </div>
          </PanelCard>
          <PanelCard className="border-amber-500/25 bg-amber-500/5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
              <p className="text-xs font-semibold text-foreground">
                Rate-limit events
              </p>
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-foreground">
              12
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              OpenAI · 8 · Anthropic · 4 · last 24h
            </p>
          </PanelCard>
        </div>
      </div>
      <div className="space-y-2.5 border-t border-border/50 pt-3">
        <IntelligenceSectionHeader
          title="AI Failure Intelligence"
          hint="Deterministic clusters with root cause and suggested fix"
        />
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SHOWCASE_FAILURE_CLUSTERS.map((cluster) => (
            <ShowcaseClusterCard key={cluster.id} cluster={cluster} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PromptUsageTrend({
  trend,
  trendPct,
}: {
  trend: ShowcasePromptTrend;
  trendPct: number | null;
}) {
  if (trend === "new") {
    return (
      <span className="inline-flex items-center rounded-full bg-brand-subtle px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-brand-strong ring-1 ring-brand-border/40">
        new
      </span>
    );
  }
  if (trend === "flat" || trendPct == null) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground">
        <Minus className="size-2.5" aria-hidden />
        flat
      </span>
    );
  }
  const up = trend === "up";
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-[10px] font-medium",
        up
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-red-600 dark:text-red-400",
      )}
    >
      <Icon className="size-2.5" aria-hidden />
      {trendPct}%
    </span>
  );
}

function CostAnalyticsPanel() {
  const total = SHOWCASE_BARS.reduce((sum, bar) => sum + bar.value, 0);
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PanelLabel
          title="Cost by feature"
          hint="Per-request USD on every gateway response"
        />
        <MetadataChips />
      </div>
      <PanelCard>
        <div className="space-y-3">
          {SHOWCASE_BARS.map((bar) => {
            const pct = Math.round((bar.value / total) * 100);
            const cost = `$${((bar.value / 100) * 540).toFixed(0)}`;
            return (
              <div key={bar.label} className="group">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-mono text-foreground/90">{bar.label}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {cost}{" "}
                    <span className="text-foreground/60">· {pct}%</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted/50">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-brand to-brand-strong transition-all duration-500 group-hover:opacity-90"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </PanelCard>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Avg cost / request", value: "$0.0266", icon: DollarSign },
          { label: "Failed spend", value: "$42.10", icon: AlertTriangle },
          { label: "Total (7d)", value: "$1,284", icon: TrendingUp },
        ].map((item) => (
          <PanelCard key={item.label} className="flex items-center gap-3 px-4 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-subtle/60 text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
              <item.icon className="size-3.5" aria-hidden />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                {item.value}
              </p>
            </div>
          </PanelCard>
        ))}
      </div>
      <div className="space-y-2.5 border-t border-border/50 pt-3">
        <IntelligenceSectionHeader
          title="AI Cost Insights"
          hint="Plain-language callouts from your usage and cost data"
        />
        <div className="grid gap-2.5 sm:grid-cols-2">
          {SHOWCASE_COST_INSIGHTS.map((insight) => (
            <ShowcaseInsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      </div>
    </div>
  );
}

function PromptAnalyticsPanel() {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-background/80 px-2 py-1 text-[10px] font-medium text-foreground">
          Last 7 days
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
          <span className="text-foreground/70">env</span>
          <span className="text-muted-foreground/50">=</span>
          <span>production</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 font-mono text-[10px] text-violet-700 dark:text-violet-300">
          <span className="text-foreground/70">prompt_name</span>
          <span className="text-muted-foreground/50">·</span>
          <span>prompt_version</span>
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Total requests", value: "48,214", hint: "▲ 12% vs previous period", icon: Activity, tone: "emerald" as const },
          { label: "Prompt tag coverage", value: "76%", hint: "36,642 tagged · 11,572 untagged", icon: Tag, tone: "violet" as const },
          { label: "Tracked prompts", value: "24", hint: "Distinct prompt_name tags", icon: Layers, tone: "sky" as const },
        ].map((item) => (
          <PanelCard key={item.label} className="flex items-center gap-3 px-4 py-3">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1",
                item.tone === "emerald" && "bg-emerald-500/10 text-emerald-600 ring-emerald-500/20 dark:text-emerald-400",
                item.tone === "violet" && "bg-violet-500/10 text-violet-600 ring-violet-500/20 dark:text-violet-400",
                item.tone === "sky" && "bg-sky-500/10 text-sky-600 ring-sky-500/20 dark:text-sky-400",
              )}
            >
              <item.icon className="size-3.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                {item.value}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{item.hint}</p>
            </div>
          </PanelCard>
        ))}
      </div>

      <PanelCard className="overflow-hidden p-0">
        <div className="border-b border-border/60 bg-muted/15 px-3 py-2">
          <PanelLabel
            title="Prompt performance"
            hint="Grouped by metadata.prompt_name · click a row for version drilldown"
          />
        </div>
        <div className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,0.5fr)_minmax(0,0.55fr)_minmax(0,0.55fr)_minmax(0,0.65fr)] gap-2 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground sm:grid">
          <span>Prompt</span>
          <span className="text-right">Usage</span>
          <span className="text-right">Avg cost</span>
          <span className="text-right">Latency</span>
          <span className="text-right">Quality</span>
          <span className="text-right">Success</span>
          <span className="text-right">Failure</span>
          <span className="text-right">Hallucination</span>
        </div>
        <div className="divide-y divide-border/50">
          {SHOWCASE_PROMPT_ROWS.map((row, index) => (
            <div
              key={row.name}
              className={cn(
                "group grid gap-2 px-3 py-2.5 text-[11px] transition-colors sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,0.5fr)_minmax(0,0.55fr)_minmax(0,0.55fr)_minmax(0,0.65fr)]",
                index === 0 ? "bg-brand-subtle/20" : "hover:bg-muted/20",
              )}
            >
              <span className="truncate font-medium text-foreground">{row.name}</span>
              <span className="inline-flex items-center justify-end gap-1.5 tabular-nums text-foreground sm:justify-end">
                {row.usage.toLocaleString()}
                <PromptUsageTrend trend={row.trend} trendPct={row.trend_pct} />
              </span>
              <span className="text-right tabular-nums text-muted-foreground">{row.avg_cost}</span>
              <span className="text-right tabular-nums text-muted-foreground">{row.avg_latency}</span>
              <span className="text-right tabular-nums text-foreground">{row.quality}</span>
              <span className="text-right tabular-nums text-emerald-600 dark:text-emerald-400">{row.success}</span>
              <span className="text-right tabular-nums text-muted-foreground">{row.failure}</span>
              <span className="text-right tabular-nums text-muted-foreground">{row.hallucination}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-border/60 bg-muted/15 px-3 py-2 text-[10px] text-muted-foreground">
          <span>4 prompts tracked in this window</span>
          <span className="inline-flex items-center gap-1">
            <ChevronRight className="size-3" aria-hidden />
            Version drilldown on click
          </span>
        </div>
      </PanelCard>

      <div className="grid gap-3 sm:grid-cols-3">
        {SHOWCASE_PROMPT_LEADERBOARDS.map((board) => (
          <PanelCard key={board.title}>
            <PanelLabel title={board.title} />
            <ol className="space-y-1.5">
              {board.rows.map((row, index) => (
                <li key={row.name} className="flex items-center gap-2 text-[11px]">
                  <span className="w-4 shrink-0 text-right tabular-nums text-muted-foreground/70">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-foreground">{row.name}</span>
                  <span className="shrink-0 tabular-nums font-medium text-foreground">{row.value}</span>
                </li>
              ))}
            </ol>
          </PanelCard>
        ))}
      </div>
    </div>
  );
}

function QualityScorePanel() {
  const dimensions = [
    { label: "Reliability", score: 91, color: "from-emerald-500 to-emerald-400" },
    { label: "Latency", score: 84, color: "from-brand to-brand-strong" },
    { label: "Trustworthiness", score: 86, color: "from-violet-500 to-violet-400" },
  ];

  return (
    <div className="grid h-full gap-4 lg:grid-cols-5">
      <PanelCard className="flex flex-col items-center justify-center border-brand-border/40 bg-brand-subtle/15 lg:col-span-2">
        <div className="relative flex size-32 items-center justify-center">
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="5" className="text-border/60" />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${87 * 2.64} 264`}
              className="text-brand-strong dark:text-brand"
            />
          </svg>
          <div className="text-center">
            <p className="text-4xl font-semibold tabular-nums tracking-tight text-foreground">87</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Org score
            </p>
          </div>
        </div>
        <TrendPill value="+2 vs last week" positive />
        <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
          Composite of reliability, latency, and trustworthiness
        </p>
        <div className="mt-4 w-full space-y-2">
          {dimensions.map((dim) => (
            <div key={dim.label}>
              <div className="flex justify-between text-[10px]">
                <span className="text-muted-foreground">{dim.label}</span>
                <span className="font-medium tabular-nums text-foreground">{dim.score}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted/60">
                <div className={cn("h-full rounded-full bg-linear-to-r", dim.color)} style={{ width: `${dim.score}%` }} />
              </div>
            </div>
          ))}
        </div>
      </PanelCard>
      <PanelCard className="lg:col-span-3">
        <PanelLabel title="Breakdown by feature & model" hint="Last 7 days" />
        <div className="space-y-2">
          {SHOWCASE_QUALITY_BREAKDOWN.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 rounded-lg border border-border/50 bg-muted/10 px-3 py-2.5 transition-colors hover:bg-muted/20"
            >
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
                {item.label}
              </span>
              <div className="hidden w-24 sm:block">
                <div className="h-1.5 overflow-hidden rounded-full bg-muted/60">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-brand to-brand-strong"
                    style={{ width: `${item.score}%` }}
                  />
                </div>
              </div>
              <span
                className={cn(
                  "w-8 shrink-0 text-right text-xs font-semibold tabular-nums",
                  item.score >= 90
                    ? "text-emerald-600 dark:text-emerald-400"
                    : item.score >= 80
                      ? "text-foreground"
                      : "text-amber-600 dark:text-amber-400",
                )}
              >
                {item.score}
              </span>
            </div>
          ))}
        </div>
      </PanelCard>
    </div>
  );
}

function CostGovernancePanel() {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Monthly budget", value: "$2,500", hint: "March 2026" },
          { label: "Spend to date", value: "$1,842", hint: "73.7% utilized" },
          { label: "Alert threshold", value: "80%", hint: "Email at 90%" },
        ].map((item) => (
          <PanelCard key={item.label}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {item.label}
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
              {item.value}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{item.hint}</p>
          </PanelCard>
        ))}
      </div>
      <PanelCard className="flex-1">
        <PanelLabel
          title="Budget utilization"
          hint="$658 remaining · 6 days left in period"
          badge={<StatusBadge label="Approaching limit" tone="warn" />}
        />
        <div className="relative mt-1">
          <div className="h-3 overflow-hidden rounded-full bg-muted/60">
            <div className="h-full w-[73.7%] rounded-full bg-linear-to-r from-brand via-brand-strong to-amber-500" />
          </div>
          <div className="absolute top-0 h-3 w-[80%] border-r-2 border-dashed border-amber-500/60" aria-hidden />
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-muted-foreground">
          <span>$0</span>
          <span className="text-amber-600 dark:text-amber-400">Alert 80%</span>
          <span>$2,500</span>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-border/50 bg-muted/15 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Over-budget behavior
            </p>
            <p className="mt-1 text-xs font-medium text-foreground">Hard stop + fallback model</p>
          </div>
          <div className="rounded-lg border border-border/50 bg-muted/15 px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Last alert
            </p>
            <p className="mt-1 text-xs font-medium text-foreground">Email · Mar 12 · 80% threshold</p>
          </div>
        </div>
      </PanelCard>
    </div>
  );
}

function CostForecastingPanel() {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <PanelCard>
          <PanelLabel title="Projected end-of-month" hint="14-day run rate model" />
          <p className="text-3xl font-semibold tabular-nums text-foreground">$2,418</p>
          <div className="mt-2">
            <StatusBadge label="↑ 4.2% vs last month" tone="warn" />
          </div>
        </PanelCard>
        <PanelCard>
          <PanelLabel title="vs. budget" hint="Trend-adjusted forecast" />
          <p className="text-3xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
            −$82
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">Projected over budget</p>
        </PanelCard>
      </div>
      <PanelCard className="flex-1">
        <PanelLabel title="Spend forecast" hint="Actual vs projected trajectory" />
        <div className="relative">
          <Sparkline variant="area" className="h-28" />
          <div className="absolute inset-x-0 bottom-0 border-t border-dashed border-muted-foreground/30" aria-hidden />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-4 text-[10px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-brand" />
              Actual spend
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-chart-line/60" />
              Projected
            </span>
          </div>
          <StatusBadge label="Updated daily · 6 AM UTC" tone="neutral" />
        </div>
      </PanelCard>
    </div>
  );
}

function CostAnomalyPanel() {
  const anomalies = [
    {
      feature: "support-bot",
      delta: "+340%",
      amount: "$186",
      baseline: "$42 avg",
      severity: "critical" as const,
    },
    {
      feature: "onboarding",
      delta: "+42%",
      amount: "$28",
      baseline: "$20 avg",
      severity: "warning" as const,
    },
    {
      feature: "search",
      delta: "+18%",
      amount: "$14",
      baseline: "$12 avg",
      severity: "warning" as const,
    },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PanelLabel title="Detected anomalies" hint="Compared to 7-day baseline" />
        <StatusBadge label="3 active · last 24h" tone="warn" />
      </div>
      <div className="grid flex-1 gap-2.5">
        {anomalies.map((anomaly) => (
          <PanelCard
            key={anomaly.feature}
            className={cn(
              "transition-colors hover:bg-background/80",
              anomaly.severity === "critical"
                ? "border-red-500/25 bg-red-500/5"
                : "border-amber-500/20",
            )}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <ShieldAlert
                    className={cn(
                      "size-3.5 shrink-0",
                      anomaly.severity === "critical"
                        ? "text-red-600 dark:text-red-400"
                        : "text-amber-600 dark:text-amber-400",
                    )}
                  />
                  <p className="truncate font-mono text-xs font-medium text-foreground">
                    {anomaly.feature}
                  </p>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Baseline {anomaly.baseline} · today {anomaly.amount}
                </p>
                <Sparkline className="mt-3 h-8" highlightIndex={24} />
              </div>
              <div className="text-right">
                <p
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    anomaly.severity === "critical"
                      ? "text-red-600 dark:text-red-400"
                      : "text-amber-600 dark:text-amber-400",
                  )}
                >
                  {anomaly.delta}
                </p>
                <StatusBadge
                  label={anomaly.severity === "critical" ? "Critical" : "Warning"}
                  tone={anomaly.severity === "critical" ? "error" : "warn"}
                />
              </div>
            </div>
          </PanelCard>
        ))}
      </div>
      <PanelCard className="bg-muted/15">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-[11px] text-muted-foreground">
            Daily job scans spend by feature, provider, and model. Alerts fire when deviation exceeds your threshold.
          </p>
        </div>
      </PanelCard>
    </div>
  );
}

function RequestLogsPanel() {
  const statusStyles = {
    ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    error: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
    rate_limited: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  } as const;

  const statusLabels = { ok: "200", error: "502", rate_limited: "429" } as const;

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
        <span className="inline-flex flex-1 items-center gap-1.5 rounded-md bg-background/80 px-2.5 py-1.5 text-[11px] text-muted-foreground sm:max-w-xs">
          <Search className="size-3.5 shrink-0" aria-hidden />
          Filter by model, feature, status…
        </span>
        <MetadataChips />
      </div>
      <PanelCard className="flex-1 overflow-hidden p-0">
        <div className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,0.6fr)_minmax(0,0.6fr)_minmax(0,0.5fr)_auto] gap-2 border-b border-border/60 bg-muted/20 px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <span>Time</span>
          <span>Model</span>
          <span>Feature</span>
          <span>Cost</span>
          <span>Latency</span>
          <span>Status</span>
          <span className="sr-only">Open</span>
        </div>
        <div className="divide-y divide-border/50">
          {SHOWCASE_LOG_ROWS.map((row, index) => (
            <div
              key={`${row.time}-${row.feature}`}
              className={cn(
                "group grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,0.9fr)_minmax(0,0.6fr)_minmax(0,0.6fr)_minmax(0,0.5fr)_auto] gap-2 px-3 py-2.5 text-[11px] transition-colors",
                index === 0 ? "bg-brand-subtle/20" : "hover:bg-muted/20",
              )}
            >
              <span className="font-mono tabular-nums text-muted-foreground">{row.time}</span>
              <span className="truncate font-mono text-foreground/90">{row.model}</span>
              <span className="truncate text-muted-foreground">{row.feature}</span>
              <span className="font-medium tabular-nums text-foreground">{row.cost}</span>
              <span className="tabular-nums text-muted-foreground">{row.latency}</span>
              <span>
                <span className={cn("inline-flex rounded px-1.5 py-0.5 font-mono text-[10px] font-medium", statusStyles[row.status])}>
                  {statusLabels[row.status]}
                </span>
              </span>
              <ChevronRight className="size-3.5 self-center text-muted-foreground/0 transition-all group-hover:text-brand-strong/70 dark:group-hover:text-brand/70" />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-border/60 bg-muted/15 px-3 py-2 text-[10px] text-muted-foreground">
          <span>Showing 4 of 48,214 requests</span>
          <span>env · feature · customer_user_id on every row</span>
        </div>
      </PanelCard>
    </div>
  );
}

const PANELS: Record<AnalyticsShowcaseTabId, React.ComponentType> = {
  observability: ObservabilityPanel,
  "request-analytics": RequestAnalyticsPanel,
  "cost-analytics": CostAnalyticsPanel,
  "prompt-analytics": PromptAnalyticsPanel,
  "quality-score": QualityScorePanel,
  "request-logs": RequestLogsPanel,
  "cost-governance": CostGovernancePanel,
  "cost-forecasting": CostForecastingPanel,
  "cost-anomaly": CostAnomalyPanel,
};

function AnalyticsTabNav({
  activeTab,
  onSelect,
}: {
  activeTab: AnalyticsShowcaseTabId;
  onSelect: (tabId: AnalyticsShowcaseTabId) => void;
}) {
  return (
    <div
      className="-mx-1 flex flex-wrap justify-center gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-none sm:overflow-visible"
      role="tablist"
      aria-label="Analytics views"
    >
      {ANALYTICS_SHOWCASE_TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(tab.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
              isActive
                ? "border-brand-border/60 bg-brand-subtle/40 text-foreground shadow-[0_0_16px_-8px_var(--brand-glow)]"
                : "border-border/50 bg-card/50 text-muted-foreground hover:border-brand-border/40 hover:text-foreground",
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden />
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export function LandingAnalyticsShowcase() {
  const [activeTab, setActiveTab] = useState<AnalyticsShowcaseTabId>(
    "observability",
  );
  const ActivePanel = PANELS[activeTab];
  const activeMeta = ANALYTICS_SHOWCASE_TABS.find((tab) => tab.id === activeTab);

  return (
    <section
      id={LANDING_ANCHORS.analytics}
      className="landing-section scroll-mt-20 py-14 sm:py-20"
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
              per-request cost in USD — plus Prompt Analytics by prompt_name /
              prompt_version, plain-language AI Cost Insights, actionable failure
              clusters, budgets, forecasting, and anomaly detection to keep spend
              under control.
            </p>
          </div>
        </LandingReveal>

        <LandingReveal delay={80} className="mt-10">
          <AnalyticsTabNav activeTab={activeTab} onSelect={setActiveTab} />
        </LandingReveal>

        <LandingReveal delay={120} className="mt-4">
          <BrowserChrome
            title={activeMeta?.label ?? "Analytics"}
            description={activeMeta?.description ?? ""}
          >
            <div
              key={activeTab}
              className="flex flex-1 flex-col animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none"
            >
              <ActivePanel />
            </div>
          </BrowserChrome>
        </LandingReveal>

        <LandingReveal delay={160} className="mt-8">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-[11px] font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Gauge className="size-3.5 text-brand-strong dark:text-brand" />
              Latency &amp; failure tracking
            </span>
            <span className="hidden h-3 w-px bg-border/60 sm:block" aria-hidden />
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-brand-strong dark:text-brand" />
              AI cost insights &amp; failure clusters
            </span>
            <span className="hidden h-3 w-px bg-border/60 sm:block" aria-hidden />
            <span className="inline-flex items-center gap-1.5">
              <Layers className="size-3.5 text-brand-strong dark:text-brand" />
              Prompt-level analytics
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
