"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Clock,
  Coins,
  DollarSign,
  X,
} from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  StatCard,
  type StatDelta,
  type StatStatus,
} from "@/components/dashboard/stat-card";
import { RateLimitPanel } from "./rate-limit-panel";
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

// Mirrors the preset keys the API route accepts. 24h buckets hourly; the rest
// bucket daily (see RANGES in app/api/analytics/route.ts).
const RANGE_OPTIONS = [
  { value: "24h", label: "Last 24 hours", bucket: "hour" as Bucket },
  { value: "7d", label: "Last 7 days", bucket: "day" as Bucket },
  { value: "30d", label: "Last 30 days", bucket: "day" as Bucket },
  { value: "90d", label: "Last 90 days", bucket: "day" as Bucket },
] as const;

type RangeKey = (typeof RANGE_OPTIONS)[number]["value"];

const numberFormatter = new Intl.NumberFormat();
const compactFormatter = new Intl.NumberFormat(undefined, { notation: "compact" });

function formatCost(value: number): string {
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(2)}`;
}

// Period-over-period delta vs the previous equal-length window.
//   higherIsBetter: true → up is good (green), false → up is bad (red),
//   undefined → neutral (just informational, e.g. request volume).
function computeDelta(
  current: number,
  previous: number,
  higherIsBetter?: boolean,
): StatDelta | undefined {
  if (previous === 0) {
    return current > 0 ? { label: "new vs prev", tone: "neutral" } : undefined;
  }
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.5) return { label: "no change vs prev", tone: "neutral" };
  const up = pct > 0;
  const tone: StatDelta["tone"] =
    higherIsBetter === undefined ? "neutral" : up === higherIsBetter ? "good" : "bad";
  return { label: `${up ? "↑" : "↓"} ${Math.abs(pct).toFixed(0)}% vs prev`, tone };
}

// Metadata cost-attribution filters. Absent keys = no filter; each maps to a
// query param consumed by the analytics RPC, re-scoping the whole dashboard.
type Filters = {
  provider?: string;
  model?: string;
  env?: string;
  feature?: string;
};

const FILTER_CONFIG = [
  { key: "provider", label: "Provider", facet: "providers" },
  { key: "model", label: "Model", facet: "models" },
  { key: "env", label: "Environment", facet: "envs" },
  { key: "feature", label: "Feature", facet: "features" },
] as const;

// Radix Select can't use an empty-string value, so "All" needs a sentinel.
const ALL = "__all__";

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
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load analytics.");
  }
  return (await res.json()) as AnalyticsResponse;
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | undefined;
  options: string[];
  onChange: (value: string | undefined) => void;
}) {
  // Keep an active value visible even if it falls outside the current facet set
  // (e.g. after switching the date range).
  const items = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(v) => onChange(v === ALL ? undefined : v)}
    >
      <SelectTrigger size="sm" className="w-40" aria-label={label}>
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>All {label.toLowerCase()}s</SelectItem>
        {items.map((opt) => (
          <SelectItem key={opt} value={opt}>
            {opt}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function AnalyticsOverview() {
  const [range, setRange] = useState<RangeKey>("7d");
  const [filters, setFilters] = useState<Filters>({});
  const bucket = RANGE_OPTIONS.find((o) => o.value === range)!.bucket;

  const { data, isPending, isFetching, isError, error } = useQuery({
    queryKey: ["analytics", range, filters],
    queryFn: () => fetchAnalytics(range, filters),
    // Keep the previous slice (and facets) on screen while a new filter loads,
    // so the controls don't flash back to a skeleton on every change.
    placeholderData: keepPreviousData,
  });

  const facets = data?.facets;
  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {facets
          ? FILTER_CONFIG.map(({ key, label, facet }) => {
              const options = facets[facet];
              if (options.length === 0) return null;
              return (
                <FilterSelect
                  key={key}
                  label={label}
                  value={filters[key]}
                  options={options}
                  onChange={(v) =>
                    setFilters((prev) => ({ ...prev, [key]: v }))
                  }
                />
              );
            })
          : null}
        {hasActiveFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilters({})}
            aria-label="Clear filters"
          >
            <X /> Clear
          </Button>
        ) : null}
        <Select value={range} onValueChange={(v) => setRange(v as RangeKey)}>
          <SelectTrigger className="w-44" aria-label="Date range">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RANGE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error instanceof Error ? error.message : "Failed to load analytics."}
        </div>
      ) : isPending ? (
        <div className="flex flex-col gap-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40"
              />
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div
                key={i}
                className="h-24 animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40"
              />
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-[324px] animate-pulse rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40"
              />
            ))}
          </div>
        </div>
      ) : (
        <div
          className={
            "flex flex-col gap-6 transition-opacity" +
            (isFetching ? " opacity-60" : "")
          }
        >
          <AnalyticsContent data={data} bucket={bucket} />
        </div>
      )}
    </div>
  );
}

// Themed grouping for the dashboard so the page reads as a skim-able spine
// (Overview → Cost → Reliability → Performance) instead of one flat stream.
function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
          {title}
        </h2>
        {description ? (
          <p className="text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function AnalyticsContent({
  data,
  bucket,
}: {
  data: AnalyticsResponse;
  bucket: Bucket;
}) {
  const { summary, summary_prev: prev } = data;
  const errorRate = summary.total_requests
    ? (summary.error_count / summary.total_requests) * 100
    : 0;
  const prevErrorRate = prev.total_requests
    ? (prev.error_count / prev.total_requests) * 100
    : 0;
  const cacheHitRate = summary.total_input_tokens
    ? (summary.cached_tokens / summary.total_input_tokens) * 100
    : 0;
  // Reserve card-level color for a genuine reliability problem: ≥5% errors is
  // critical, ≥1% is worth a warning, anything lower stays neutral.
  const errorStatus: StatStatus =
    errorRate >= 5 ? "critical" : errorRate >= 1 ? "warning" : "ok";

  return (
    <>
      <Section
        title="Overview"
        description="Headline usage, cost, and reliability for the selected range."
      >
        {/* Hero row: the three numbers users check daily, enlarged. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            size="hero"
            label="Total cost"
            value={formatCost(summary.total_cost)}
            icon={DollarSign}
            delta={computeDelta(summary.total_cost, prev.total_cost, false)}
          />
          <StatCard
            size="hero"
            label="Total requests"
            value={numberFormatter.format(summary.total_requests)}
            icon={Activity}
            delta={computeDelta(summary.total_requests, prev.total_requests)}
          />
          <StatCard
            size="hero"
            status={errorStatus}
            label="Error rate"
            value={`${errorRate.toFixed(1)}%`}
            icon={AlertTriangle}
            delta={computeDelta(errorRate, prevErrorRate, false)}
            hint={`${numberFormatter.format(summary.error_count)} error${summary.error_count === 1 ? "" : "s"} · ${formatCost(summary.failed_cost)} wasted`}
          />
        </div>
        {/* Secondary row: supporting detail, smaller. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard
            label="Avg latency"
            value={`${numberFormatter.format(Math.round(summary.avg_latency))} ms`}
            icon={Clock}
            delta={computeDelta(summary.avg_latency, prev.avg_latency, false)}
            hint={`p95 ${numberFormatter.format(Math.round(summary.p95_latency))} ms · p99 ${numberFormatter.format(Math.round(summary.p99_latency))} ms`}
          />
          <StatCard
            label="Total tokens"
            value={compactFormatter.format(summary.total_tokens)}
            icon={Coins}
            delta={computeDelta(summary.total_tokens, prev.total_tokens)}
            hint={`${cacheHitRate.toFixed(1)}% cached · ${compactFormatter.format(summary.cached_tokens)} tokens`}
          />
        </div>
      </Section>

      <Section title="Cost" description="Where your spend is going.">
        <div className="grid gap-4 lg:grid-cols-2">
          <CostOverTimeChart data={data.timeseries} bucket={bucket} />
          <DimensionBreakdownChart data={data} />
        </div>
        <SpendInsights data={data} />
      </Section>

      <Section
        title="Reliability"
        description="Failures, throttling, and current rate-limit headroom."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <RequestsOverTimeChart data={data.timeseries} bucket={bucket} />
          <FailuresChart data={data} />
        </div>
        <RateLimitPanel data={data} />
      </Section>

      <Section title="Performance" description="Upstream latency over time.">
        <LatencyTrendChart data={data.timeseries} bucket={bucket} />
      </Section>
    </>
  );
}
