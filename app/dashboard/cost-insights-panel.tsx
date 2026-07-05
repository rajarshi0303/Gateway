"use client";

import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  Lightbulb,
  Sparkles,
  TrendingUp,
  Trophy,
  TriangleAlert,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  insightsResponseSchema,
  type Insight,
} from "@/lib/validations/insights";
import { useAnalyticsData } from "./analytics-data-provider";
import { AnalyticsSection } from "./analytics-section";

// Icon per insight kind (the rule engine's `kind`, see insights.rules.ts).
const KIND_ICON: Record<Insight["kind"], LucideIcon> = {
  trend: TrendingUp,
  comparison: ArrowLeftRight,
  top_spender: Trophy,
  anomaly: TriangleAlert,
  optimization: Lightbulb,
};

// Severity → card toning. Mirrors the emerald/amber/red house style used by
// anomaly-widget.tsx and StatCard.
const SEVERITY_CARD: Record<Insight["severity"], string> = {
  info: "border-border/60",
  warning: "border-amber-300/60 dark:border-amber-900/50",
  critical: "border-red-300/60 dark:border-red-900/50",
};

const SEVERITY_ICON: Record<Insight["severity"], string> = {
  info: "bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  critical: "bg-red-500/10 text-red-600 dark:text-red-400",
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

function InsightCard({ insight }: { insight: Insight }) {
  const Icon = KIND_ICON[insight.kind];
  return (
    <Card
      className={cn(
        "gap-0 py-0 shadow-sm",
        SEVERITY_CARD[insight.severity],
      )}
    >
      <CardContent className="flex items-start gap-3 p-4">
        <div
          className={cn(
            "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
            SEVERITY_ICON[insight.severity],
          )}
        >
          <Icon className="size-3.5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug text-foreground">
            {insight.title}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {insight.body}
          </p>
        </div>
      </CardContent>
    </Card>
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
    // Insights change slowly; treat them as fresh for 5 minutes so navigating
    // away and back (or a remount) reuses the cached result instead of recomputing.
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
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <Card className="border-border/60 shadow-sm">
          <CardContent className="flex items-center gap-2 p-4 text-xs text-muted-foreground">
            <TriangleAlert className="size-3.5" />
            Couldn&apos;t load insights. Refresh or try again shortly.
          </CardContent>
        </Card>
      ) : !data || data.length === 0 ? (
        <Card className="border-border/60 shadow-sm">
          <CardContent className="flex items-center gap-2 p-4 text-xs text-muted-foreground">
            <Sparkles className="size-3.5" />
            Not enough data yet for insights — they appear once this range has
            enough usage to compare against the previous period.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((insight) => (
            <InsightCard key={insight.id} insight={insight} />
          ))}
        </div>
      )}
    </AnalyticsSection>
  );
}
