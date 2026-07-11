"use client";

import type { LucideIcon } from "lucide-react";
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

const SEVERITY_ICON: Record<FailureCluster["severity"], string> = {
  info: "border-brand-border/40 bg-brand-subtle/60 text-brand-strong",
  warning:
    "border-amber-200/60 bg-amber-500/8 text-amber-700 dark:border-amber-800/40 dark:text-amber-400",
  critical: "border-destructive/25 bg-destructive/10 text-destructive",
};

const SEVERITY_LABEL: Record<FailureCluster["severity"], string> = {
  info: "Info",
  warning: "Watch",
  critical: "Critical",
};

const SEVERITY_PILL: Record<FailureCluster["severity"], string> = {
  info: "border-border/60 bg-muted/40 text-muted-foreground",
  warning:
    "border-amber-200/60 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400",
  critical: "border-destructive/25 bg-destructive/8 text-destructive",
};

const SEVERITY_ACCENT: Record<FailureCluster["severity"], string> = {
  info: "via-brand/40",
  warning: "via-amber-400/50",
  critical: "via-destructive/45",
};

const SEVERITY_RING: Record<FailureCluster["severity"], string> = {
  info: "hover:border-brand-border/45 hover:shadow-brand-border/10",
  warning: "hover:border-amber-300/50 dark:hover:border-amber-800/40",
  critical: "hover:border-destructive/35",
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
      <span className="inline-flex items-center gap-0.5 rounded-md border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
        <Minus className="size-3" />
        flat
      </span>
    );
  }
  const up = cluster.trend === "up";
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
        up
          ? "border-destructive/20 bg-destructive/8 text-destructive"
          : "border-border/60 bg-muted/40 text-(--chart-success)",
      )}
    >
      <Icon className="size-3" />
      {Math.abs(cluster.delta_pct)}%
    </span>
  );
}

function ClusterCard({ cluster }: { cluster: FailureCluster }) {
  const affected = cluster.top_model
    ? `${cluster.top_provider ?? "—"} · ${cluster.top_model}`
    : (cluster.top_provider ?? null);
  const extraModels =
    cluster.models_affected > 1 ? cluster.models_affected - 1 : 0;

  return (
    <Card
      className={cn(
        "group/cluster relative gap-0 overflow-hidden border-border/50 py-0 shadow-sm transition-all duration-200",
        "dashboard-surface hover:shadow-md",
        SEVERITY_RING[cluster.severity],
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent opacity-70 transition-opacity duration-200 group-hover/cluster:opacity-100",
          SEVERITY_ACCENT[cluster.severity],
        )}
      />

      <CardContent className="flex h-full flex-col gap-2.5 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-lg border",
              SEVERITY_ICON[cluster.severity],
            )}
          >
            {cluster.severity === "critical" ? (
              <ShieldAlert className="size-3.5" />
            ) : (
              <TriangleAlert className="size-3.5" />
            )}
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 items-center rounded-full border px-1.5 py-0 text-[10px] font-semibold tracking-wide",
              SEVERITY_PILL[cluster.severity],
            )}
          >
            {SEVERITY_LABEL[cluster.severity]}
          </span>
        </div>

        <div className="min-w-0 space-y-1">
          <p className="line-clamp-1 text-[13px] font-semibold leading-snug tracking-tight text-foreground">
            {cluster.title}
          </p>
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="text-lg font-semibold tabular-nums tracking-tight text-foreground">
              {cluster.count.toLocaleString()}
            </span>
            <span className="text-[11px] text-muted-foreground">
              failure{cluster.count === 1 ? "" : "s"}
            </span>
            <TrendBadge cluster={cluster} />
          </div>
          {affected ? (
            <p className="truncate text-[11px] text-muted-foreground">
              {affected}
              {extraModels > 0
                ? ` (+${extraModels} model${extraModels === 1 ? "" : "s"})`
                : ""}
            </p>
          ) : null}
        </div>

        <div className="mt-auto grid gap-1.5 border-t border-border/40 pt-2.5 text-[11px] leading-relaxed">
          <div className="line-clamp-2">
            <span className="font-medium text-foreground">Root cause: </span>
            <span className="text-muted-foreground">{cluster.root_cause}</span>
          </div>
          <div className="flex items-start gap-1">
            <ArrowRight className="mt-0.5 size-3 shrink-0 text-brand-strong" />
            <span className="line-clamp-2">
              <span className="font-medium text-foreground">Fix: </span>
              <span className="text-muted-foreground">
                {cluster.suggested_fix}
              </span>
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FailuresEmptyState({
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
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="dashboard-surface flex flex-col gap-2.5 rounded-xl border border-border/50 p-3.5"
            >
              <div className="flex items-start justify-between">
                <Skeleton className="size-7 rounded-lg" />
                <Skeleton className="h-4 w-12 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-2/3" />
              <Skeleton className="h-5 w-20" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <FailuresEmptyState
          icon={TriangleAlert}
          title="Couldn’t load failure intelligence"
          description="Refresh the page or try again shortly. Your filters and range are unchanged."
        />
      ) : !data || data.length === 0 ? (
        <FailuresEmptyState
          icon={Sparkles}
          title="No failures in this range"
          description="Clusters appear once this range has failed requests to group."
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((cluster) => (
            <ClusterCard key={cluster.id} cluster={cluster} />
          ))}
        </div>
      )}
    </AnalyticsSection>
  );
}
