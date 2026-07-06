"use client";

import {
  ArrowRight,
  Minus,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  failuresResponseSchema,
  type FailureCluster,
} from "@/lib/validations/failure-intelligence";
import { useAnalyticsData } from "./analytics-data-provider";
import { AnalyticsSection } from "./analytics-section";

// Severity → card + icon toning. Mirrors the emerald/amber/red house style used by
// cost-insights-panel.tsx.
const SEVERITY_CARD: Record<FailureCluster["severity"], string> = {
  info: "border-border/60",
  warning: "border-amber-300/60 dark:border-amber-900/50",
  critical: "border-red-300/60 dark:border-red-900/50",
};

const SEVERITY_ICON: Record<FailureCluster["severity"], string> = {
  info: "bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  critical: "bg-red-500/10 text-red-600 dark:text-red-400",
};

const SEVERITY_LABEL: Record<FailureCluster["severity"], string> = {
  info: "Info",
  warning: "Warning",
  critical: "Critical",
};

const SEVERITY_PILL: Record<FailureCluster["severity"], string> = {
  info: "bg-muted text-muted-foreground",
  warning:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400 ring-1 ring-amber-300/40",
  critical: "bg-red-500/10 text-red-700 dark:text-red-400 ring-1 ring-red-300/40",
};

async function fetchFailures(
  range: string,
  filters: Record<string, string | undefined>,
): Promise<FailureCluster[]> {
  const params = new URLSearchParams({ range });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const res = await fetch(`/api/failures?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load failure intelligence.");
  const parsed = failuresResponseSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error("Malformed failure intelligence response.");
  return parsed.data.data;
}

function TrendBadge({ cluster }: { cluster: FailureCluster }) {
  if (cluster.trend === "flat" || cluster.delta_pct == null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="size-3" /> flat
      </span>
    );
  }
  const up = cluster.trend === "up";
  const Icon = up ? TrendingUp : TrendingDown;
  // For failures, up is bad (red), down is good (emerald).
  const tone = up
    ? "text-red-600 dark:text-red-400"
    : "text-emerald-600 dark:text-emerald-400";
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", tone)}>
      <Icon className="size-3" />
      {Math.abs(cluster.delta_pct)}%
    </span>
  );
}

function ClusterCard({ cluster }: { cluster: FailureCluster }) {
  const affected = cluster.top_model
    ? `${cluster.top_provider ?? "—"} · ${cluster.top_model}`
    : cluster.top_provider ?? null;
  const extraModels = cluster.models_affected > 1 ? cluster.models_affected - 1 : 0;

  return (
    <Card className={cn("gap-0 py-0 shadow-sm", SEVERITY_CARD[cluster.severity])}>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
              SEVERITY_ICON[cluster.severity],
            )}
          >
            {cluster.severity === "critical" ? (
              <ShieldAlert className="size-3.5" />
            ) : (
              <TriangleAlert className="size-3.5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold leading-snug text-foreground">
                {cluster.title}
              </p>
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                  SEVERITY_PILL[cluster.severity],
                )}
              >
                {SEVERITY_LABEL[cluster.severity]}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-semibold tabular-nums text-foreground">
                {cluster.count.toLocaleString()}
              </span>
              <span className="text-xs text-muted-foreground">
                failure{cluster.count === 1 ? "" : "s"}
              </span>
              <TrendBadge cluster={cluster} />
            </div>
            {affected ? (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {affected}
                {extraModels > 0 ? ` (+${extraModels} model${extraModels === 1 ? "" : "s"})` : ""}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-1.5 border-t border-border/60 pt-3 text-xs">
          <div>
            <span className="font-medium text-foreground">Root cause: </span>
            <span className="text-muted-foreground">{cluster.root_cause}</span>
          </div>
          <div className="flex items-start gap-1.5">
            <ArrowRight className="mt-0.5 size-3 shrink-0 text-brand-strong" />
            <span>
              <span className="font-medium text-foreground">Suggested fix: </span>
              <span className="text-muted-foreground">{cluster.suggested_fix}</span>
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * AI Failure Intelligence — deterministic, rule-based failure clusters generated
 * from the same request-log + guardrail data as the reliability charts. Reacts to
 * the shared range + filter toolbar (via useAnalyticsData) and fetches /api/failures,
 * keyed identically to the analytics query so a range/filter change refetches.
 */
export function FailureIntelligencePanel() {
  const { range, filters } = useAnalyticsData();

  const { data, isPending, isError } = useQuery({
    queryKey: ["failures", range, filters],
    queryFn: () => fetchFailures(range, filters),
    placeholderData: keepPreviousData,
    // Failure clusters change slowly; treat them as fresh for 5 minutes so
    // navigating away and back reuses the cached result instead of recomputing.
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return (
    <AnalyticsSection
      id="failures"
      title="AI Failure Intelligence"
      description="Failures grouped into actionable clusters with root cause, suggested fix, severity, and trend."
    >
      {isPending ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <Card className="border-border/60 shadow-sm">
          <CardContent className="flex items-center gap-2 p-4 text-xs text-muted-foreground">
            <TriangleAlert className="size-3.5" />
            Couldn&apos;t load failure intelligence. Refresh or try again shortly.
          </CardContent>
        </Card>
      ) : !data || data.length === 0 ? (
        <Card className="border-border/60 shadow-sm">
          <CardContent className="flex items-center gap-2 p-4 text-xs text-muted-foreground">
            <Sparkles className="size-3.5" />
            No failures in this range — nothing to cluster. Clusters appear once this
            range has failed requests to group.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((cluster) => (
            <ClusterCard key={cluster.id} cluster={cluster} />
          ))}
        </div>
      )}
    </AnalyticsSection>
  );
}
