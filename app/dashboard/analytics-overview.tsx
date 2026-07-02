"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Clock,
  Coins,
  DollarSign,
} from "lucide-react";

import {
  AnalyticsFilterToolbar,
  type AnalyticsFilters,
  type AnalyticsRangeKey,
} from "@/components/dashboard/analytics-filter-toolbar";
import { formatCostUsd } from "@/lib/utils";
import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import { RateLimitPanel } from "./rate-limit-panel";
import { RateLimitedByProvider } from "./rate-limited-by-provider";
import { SpendInsights } from "./spend-insights";
import {
  type AnalyticsResponse,
  type Bucket,
  CostOverTimeChart,
  DimensionBreakdownChart,
  FailuresChart,
  LatencyTrendChart,
  RequestsOverTimeChart,
} from "./analytics-charts";

type RangeKey = AnalyticsRangeKey;

const numberFormatter = new Intl.NumberFormat();
const compactFormatter = new Intl.NumberFormat(undefined, {
  notation: "compact",
});

type Filters = AnalyticsFilters;

const BUCKET_BY_RANGE: Record<RangeKey, Bucket> = {
  "24h": "hour",
  "7d": "day",
  "30d": "day",
  "90d": "day",
};

async function fetchAnalytics(
  range: RangeKey,
  filters: Filters,
): Promise<AnalyticsResponse> {
  const params = new URLSearchParams({ range });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const res = await fetch(`/api/analytics?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? "Failed to load analytics.");
  }
  return (await res.json()) as AnalyticsResponse;
}

// ── Main component ────────────────────────────────────────────────────────────

export function AnalyticsOverview({
  budgetSlot,
  anomalySlot,
}: {
  budgetSlot?: React.ReactNode;
  anomalySlot?: React.ReactNode;
}) {
  const [range, setRange] = useState<RangeKey>("7d");
  const [filters, setFilters] = useState<Filters>({});
  const bucket = BUCKET_BY_RANGE[range];

  const { data, isPending, isFetching, isError, error } = useQuery({
    queryKey: ["analytics", range, filters],
    queryFn: () => fetchAnalytics(range, filters),
    placeholderData: keepPreviousData,
  });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AnalyticsFilterToolbar
        facets={data?.facets}
        filters={filters}
        onFiltersChange={setFilters}
        range={range}
        onRangeChange={setRange}
        isFetching={isFetching}
        isPending={isPending}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        {budgetSlot}
        {anomalySlot}

        {isError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error instanceof Error
              ? error.message
              : "Failed to load analytics."}
          </div>
        ) : isPending ? (
          <LoadingSkeleton />
        ) : (
          <div
            className={
              "flex flex-col gap-10 transition-opacity" +
              (isFetching ? " opacity-70" : "")
            }
          >
            <AnalyticsContent data={data} bucket={bucket} />
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

// ── Loading skeleton ──────────────────────────────────────────────────────────

function PulseSlab({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl border border-border/50 bg-muted/40 ${className ?? ""}`}
    />
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <SectionLabel />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <PulseSlab className="h-[76px]" />
          <PulseSlab className="h-[76px]" />
          <PulseSlab className="h-[76px]" />
          <PulseSlab className="h-[76px]" />
          <PulseSlab className="h-[76px]" />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <SectionLabel />
        <div className="grid gap-4 lg:grid-cols-2">
          <PulseSlab className="h-[340px]" />
          <PulseSlab className="h-[340px]" />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <SectionLabel />
        <div className="grid gap-4 lg:grid-cols-2">
          <PulseSlab className="h-[340px]" />
          <PulseSlab className="h-[340px]" />
        </div>
      </div>
    </div>
  );
}

function SectionLabel() {
  return (
    <div className="border-b border-border/60 pb-3">
      <div className="flex flex-col gap-1.5">
        <div className="h-3.5 w-28 animate-pulse rounded bg-muted/60" />
        <div className="h-2.5 w-44 animate-pulse rounded bg-muted/40" />
      </div>
    </div>
  );
}

// ── Section ───────────────────────────────────────────────────────────────────

function Section({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="flex scroll-mt-36 flex-col gap-5">
      <div className="border-b border-border/60 pb-3">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

// ── Content ───────────────────────────────────────────────────────────────────

function AnalyticsContent({
  data,
  bucket,
}: {
  data: AnalyticsResponse;
  bucket: Bucket;
}) {
  const { summary } = data;

  const errorRate = summary.total_requests
    ? (summary.error_count / summary.total_requests) * 100
    : 0;
  const cacheHitRate = summary.total_input_tokens
    ? (summary.cached_tokens / summary.total_input_tokens) * 100
    : 0;

  return (
    <>
      <Section
        id="overview"
        title="Overview"
        description="Headline usage, cost, and reliability for the selected range."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <MetricOverviewCard
            label="Total cost"
            value={formatCostUsd(summary.total_cost)}
            icon={DollarSign}
            iconClassName="bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40"
            hint="Upstream spend for the selected range"
          />
          <MetricOverviewCard
            label="Total requests"
            value={numberFormatter.format(summary.total_requests)}
            icon={Activity}
            iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            hint="API traffic in the selected period"
          />
          <MetricOverviewCard
            label="Error rate"
            value={`${errorRate.toFixed(1)}%`}
            icon={AlertTriangle}
            iconClassName={
              errorRate >= 5
                ? "bg-red-500/10 text-red-600 dark:text-red-400"
                : errorRate >= 1
                  ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            }
            valueClassName={
              errorRate >= 5
                ? "text-red-600 dark:text-red-400"
                : errorRate >= 1
                  ? "text-amber-600 dark:text-amber-500"
                  : undefined
            }
            progress={errorRate}
            progressClassName={
              errorRate >= 5
                ? "bg-red-500"
                : errorRate >= 1
                  ? "bg-amber-500"
                  : "bg-emerald-500"
            }
            hint={`${numberFormatter.format(summary.error_count)} error${summary.error_count === 1 ? "" : "s"} · ${formatCostUsd(summary.failed_cost)} wasted`}
          />
          <MetricOverviewCard
            label="Avg latency"
            value={`${numberFormatter.format(Math.round(summary.avg_latency))} ms`}
            icon={Clock}
            iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
            hint={`P95 ${numberFormatter.format(Math.round(summary.p95_latency))} ms · P99 ${numberFormatter.format(Math.round(summary.p99_latency))} ms`}
          />
          <MetricOverviewCard
            label="Total tokens"
            value={compactFormatter.format(summary.total_tokens)}
            icon={Coins}
            iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
            hint={`${cacheHitRate.toFixed(1)}% cached · ${compactFormatter.format(summary.cached_tokens)} tokens`}
          />
        </div>
      </Section>

      <Section id="cost" title="Cost" description="Where your spend is going.">
        <div className="grid gap-4 lg:grid-cols-2">
          <CostOverTimeChart data={data.timeseries} bucket={bucket} />
          <DimensionBreakdownChart data={data} />
        </div>
        <SpendInsights data={data} />
      </Section>

      <Section
        id="reliability"
        title="Reliability"
        description="Failures, throttling, and current rate-limit headroom."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <RequestsOverTimeChart data={data.timeseries} bucket={bucket} />
          <FailuresChart data={data} />
        </div>
        <RateLimitedByProvider data={data} />
        <RateLimitPanel data={data} />
      </Section>

      <Section id="performance" title="Performance" description="Upstream latency over time.">
        <LatencyTrendChart data={data.timeseries} bucket={bucket} />
      </Section>
    </>
  );
}
