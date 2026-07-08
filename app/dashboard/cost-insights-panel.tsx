"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Lightbulb,
  Sparkles,
  TrendingUp,
  Trophy,
  TriangleAlert,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatCostUsd } from "@/lib/utils";
import {
  insightsResponseSchema,
  type Insight,
} from "@/lib/validations/insights";
import { useAnalyticsData } from "./analytics-data-provider";
import { AnalyticsSection } from "./analytics-section";

const KIND_ICON: Record<Insight["kind"], LucideIcon> = {
  trend: TrendingUp,
  comparison: ArrowLeftRight,
  top_spender: Trophy,
  anomaly: TriangleAlert,
  optimization: Lightbulb,
};

const KIND_LABEL: Record<Insight["kind"], string> = {
  trend: "Trend",
  comparison: "Comparison",
  top_spender: "Top spender",
  anomaly: "Anomaly",
  optimization: "Optimization",
};

const SEVERITY_LABEL: Record<Insight["severity"], string> = {
  info: "Info",
  warning: "Watch",
  critical: "Critical",
};

const SEVERITY_PILL: Record<Insight["severity"], string> = {
  info: "border-border/60 bg-muted/40 text-muted-foreground",
  warning:
    "border-amber-200/60 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400",
  critical:
    "border-destructive/25 bg-destructive/8 text-destructive",
};

const SEVERITY_ICON: Record<Insight["severity"], string> = {
  info: "border-brand-border/40 bg-brand-subtle/60 text-brand-strong",
  warning:
    "border-amber-200/60 bg-amber-500/8 text-amber-700 dark:border-amber-800/40 dark:text-amber-400",
  critical: "border-destructive/25 bg-destructive/10 text-destructive",
};

const SEVERITY_ACCENT: Record<Insight["severity"], string> = {
  info: "via-brand/40",
  warning: "via-amber-400/50",
  critical: "via-destructive/45",
};

const SEVERITY_RING: Record<Insight["severity"], string> = {
  info: "hover:border-brand-border/45 hover:shadow-brand-border/10",
  warning: "hover:border-amber-300/50 dark:hover:border-amber-800/40",
  critical: "hover:border-destructive/35",
};

async function fetchInsights(
  range: string,
  filters: Record<string, string | undefined>,
): Promise<Insight[]> {
  const params = new URLSearchParams({ range });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const res = await fetch(`/api/insights?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load insights.");
  const parsed = insightsResponseSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error("Malformed insights response.");
  return parsed.data.data;
}

function formatMetric(insight: Insight): string | null {
  if (insight.metric == null || !Number.isFinite(insight.metric)) return null;
  // Cost Insights metrics are spend figures from the rule engine.
  return formatCostUsd(insight.metric);
}

function DeltaBadge({ deltaPct }: { deltaPct: number }) {
  const up = deltaPct > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  // For cost insights, up is usually worse — still keep the direction clear.
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
        up
          ? "border-destructive/20 bg-destructive/8 text-destructive"
          : "border-border/60 bg-muted/40 text-muted-foreground",
      )}
    >
      <Icon className="size-3" />
      {up ? "+" : ""}
      {deltaPct.toFixed(0)}%
    </span>
  );
}

function InsightCard({ insight }: { insight: Insight }) {
  const Icon = KIND_ICON[insight.kind];
  const metric = formatMetric(insight);
  const hasDelta =
    insight.delta_pct != null && Number.isFinite(insight.delta_pct);

  return (
    <Card
      className={cn(
        "group/insight relative gap-0 overflow-hidden border-border/50 py-0 shadow-sm transition-all duration-200",
        "dashboard-surface hover:shadow-md",
        SEVERITY_RING[insight.severity],
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent opacity-70 transition-opacity duration-200 group-hover/insight:opacity-100",
          SEVERITY_ACCENT[insight.severity],
        )}
      />

      <CardContent className="flex h-full flex-col gap-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200",
              SEVERITY_ICON[insight.severity],
            )}
          >
            <Icon className="size-3.5" />
          </div>

          <div className="flex min-w-0 shrink flex-wrap items-center justify-end gap-1">
            <Badge
              variant="outline"
              className="border-border/60 bg-muted/30 px-1.5 py-0 text-[10px] font-medium text-muted-foreground"
            >
              {KIND_LABEL[insight.kind]}
            </Badge>
            <span
              className={cn(
                "inline-flex items-center rounded-full border px-1.5 py-0 text-[10px] font-semibold tracking-wide",
                SEVERITY_PILL[insight.severity],
              )}
            >
              {SEVERITY_LABEL[insight.severity]}
            </span>
          </div>
        </div>

        <div className="min-w-0 space-y-1">
          <p className="line-clamp-2 text-[13px] font-semibold leading-snug tracking-tight text-foreground">
            {insight.title}
          </p>
          <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
            {insight.body}
          </p>
        </div>

        {metric || hasDelta || insight.dimension ? (
          <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-border/40 pt-2.5">
            {metric ? (
              <span className="text-xs font-semibold tabular-nums tracking-tight text-foreground">
                {metric}
              </span>
            ) : null}
            {hasDelta ? <DeltaBadge deltaPct={insight.delta_pct!} /> : null}
            {insight.dimension ? (
              <span className="ml-auto text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {insight.dimension}
              </span>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function InsightsEmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="dashboard-surface flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 px-6 py-12 text-center">
      <div className="mb-3 flex size-11 items-center justify-center rounded-xl border border-border/50 bg-muted/30 text-muted-foreground">
        <Icon className="size-4" />
      </div>
      <p className="text-sm font-semibold tracking-tight text-foreground">
        {title}
      </p>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
    </div>
  );
}

/**
 * AI Cost Insights — deterministic, rule-based insights auto-generated from the
 * same usage/cost data as the charts. Reacts to the shared range + filter toolbar
 * (via useAnalyticsData) and fetches /api/insights, keyed identically to the
 * analytics query so a range/filter change refetches.
 */
export function CostInsightsPanel() {
  const { range, filters } = useAnalyticsData();

  const { data, isPending, isError } = useQuery({
    queryKey: ["insights", range, filters],
    queryFn: () => fetchInsights(range, filters),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return (
    <AnalyticsSection
      id="insights"
      title="AI Cost Insights"
      description="Automatic, plain-language callouts from your usage and cost data."
    >
      {isPending ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="dashboard-surface flex flex-col gap-2.5 rounded-xl border border-border/50 p-3.5"
            >
              <div className="flex items-start justify-between">
                <Skeleton className="size-7 rounded-lg" />
                <div className="flex gap-1">
                  <Skeleton className="h-4 w-14 rounded-full" />
                  <Skeleton className="h-4 w-10 rounded-full" />
                </div>
              </div>
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <InsightsEmptyState
          icon={TriangleAlert}
          title="Couldn’t load insights"
          description="Refresh the page or try again shortly. Your filters and range are unchanged."
        />
      ) : !data || data.length === 0 ? (
        <InsightsEmptyState
          icon={Sparkles}
          title="No insights yet"
          description="They appear once this range has enough usage to compare against the previous period."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      )}
    </AnalyticsSection>
  );
}
