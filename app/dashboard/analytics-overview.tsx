"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Clock,
  Coins,
  DollarSign,
  Loader2,
  SlidersHorizontal,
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
import { formatCostUsd } from "@/lib/utils";
import {
  StatCard,
  type StatDelta,
  type StatStatus,
} from "@/components/dashboard/stat-card";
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

const RANGE_OPTIONS = [
  { value: "24h", label: "Last 24 hours", bucket: "hour" as Bucket },
  { value: "7d", label: "Last 7 days", bucket: "day" as Bucket },
  { value: "30d", label: "Last 30 days", bucket: "day" as Bucket },
  { value: "90d", label: "Last 90 days", bucket: "day" as Bucket },
] as const;

type RangeKey = (typeof RANGE_OPTIONS)[number]["value"];

const numberFormatter = new Intl.NumberFormat();
const compactFormatter = new Intl.NumberFormat(undefined, {
  notation: "compact",
});

function computeDelta(
  current: number,
  previous: number,
  higherIsBetter?: boolean,
): StatDelta | undefined {
  if (previous === 0) {
    return current > 0 ? { label: "new vs prev", tone: "neutral" } : undefined;
  }
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.5)
    return { label: "no change vs prev", tone: "neutral" };
  const up = pct > 0;
  const tone: StatDelta["tone"] =
    higherIsBetter === undefined
      ? "neutral"
      : up === higherIsBetter
        ? "good"
        : "bad";
  return {
    label: `${up ? "↑" : "↓"} ${Math.abs(pct).toFixed(0)}% vs prev`,
    tone,
  };
}

type Filters = {
  provider?: string;
  model?: string;
  env?: string;
  feature?: string;
};

const FILTER_CONFIG = [
  { key: "provider", label: "Provider", facet: "providers" },
  { key: "model", label: "Model", facet: "models" },
  { key: "env", label: "Env", facet: "envs" },
  { key: "feature", label: "Feature", facet: "features" },
] as const;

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
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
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
  const items =
    value && !options.includes(value) ? [value, ...options] : options;
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(v) => onChange(v === ALL ? undefined : v)}
    >
      <SelectTrigger
        size="sm"
        className="h-7 w-32 rounded-md text-xs"
        aria-label={label}
      >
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

// ── Main component ────────────────────────────────────────────────────────────

export function AnalyticsOverview() {
  const [range, setRange] = useState<RangeKey>("7d");
  const [filters, setFilters] = useState<Filters>({});
  const bucket = RANGE_OPTIONS.find((o) => o.value === range)!.bucket;

  const { data, isPending, isFetching, isError, error } = useQuery({
    queryKey: ["analytics", range, filters],
    queryFn: () => fetchAnalytics(range, filters),
    placeholderData: keepPreviousData,
  });

  const facets = data?.facets;
  const hasActiveFilters = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col gap-8">
      {/* ── Sticky toolbar ── */}
      <div className="sticky top-14 z-10 -mx-1 px-1">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E0D4C4]/90 bg-[#FEFDFB]/90 px-4 py-3 shadow-sm shadow-black/3 backdrop-blur-md dark:border-border/60 dark:bg-card/85 dark:shadow-black/10">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 pr-1 text-xs font-medium text-muted-foreground">
              <SlidersHorizontal className="size-3.5" />
              Filters
            </div>
            <div className="h-4 w-px bg-border/70" />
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
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters({})}
                className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
                aria-label="Clear filters"
              >
                <X className="size-3" />
                Clear
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isFetching && !isPending ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Loader2 className="size-3 animate-spin" />
                Updating
              </span>
            ) : null}
            <Select value={range} onValueChange={(v) => setRange(v as RangeKey)}>
              <SelectTrigger
                className="h-7 w-40 text-xs"
                aria-label="Date range"
              >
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
        </div>
      </div>

      {isError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error instanceof Error ? error.message : "Failed to load analytics."}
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
          <PulseSlab className="h-[88px]" />
          <PulseSlab className="h-[88px]" />
          <PulseSlab className="h-[88px]" />
          <PulseSlab className="h-[88px]" />
          <PulseSlab className="h-[88px]" />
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
    <div className="flex items-start gap-3 border-b border-[#E0D4C4] pb-4 dark:border-border/40">
      <div className="mt-[3px] h-5 w-1 shrink-0 animate-pulse rounded-sm bg-[#D4C4B0] dark:bg-muted" />
      <div className="flex flex-col gap-1.5">
        <div className="h-3.5 w-28 animate-pulse rounded bg-[#EDE5DA] dark:bg-muted" />
        <div className="h-2.5 w-44 animate-pulse rounded bg-[#EDE5DA] dark:bg-muted" />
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
      <div className="flex items-start gap-3.5 border-b border-[#E0D4C4] pb-4 dark:border-border/40">
        <div className="mt-[3px] h-5 w-1 shrink-0 rounded-sm bg-[#8B7355] dark:bg-primary" />
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[15px] font-semibold tracking-tight text-[#2C2C2C] dark:text-foreground">
            {title}
          </h2>
          {description && (
            <p className="text-xs leading-relaxed text-[#999999] dark:text-muted-foreground">
              {description}
            </p>
          )}
        </div>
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
  const errorStatus: StatStatus =
    errorRate >= 5 ? "critical" : errorRate >= 1 ? "warning" : "ok";

  return (
    <>
      <Section
        id="overview"
        title="Overview"
        description="Headline usage, cost, and reliability for the selected range."
      >
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          <StatCard
            size="compact"
            accent="amber"
            label="Total cost"
            value={formatCostUsd(summary.total_cost)}
            icon={DollarSign}
            delta={computeDelta(summary.total_cost, prev.total_cost, false)}
          />
          <StatCard
            size="compact"
            accent="emerald"
            label="Total requests"
            value={numberFormatter.format(summary.total_requests)}
            icon={Activity}
            delta={computeDelta(summary.total_requests, prev.total_requests)}
          />
          <StatCard
            size="compact"
            status={errorStatus}
            label="Error rate"
            value={`${errorRate.toFixed(1)}%`}
            icon={AlertTriangle}
            delta={computeDelta(errorRate, prevErrorRate, false)}
            hint={`${numberFormatter.format(summary.error_count)} error${summary.error_count === 1 ? "" : "s"} · ${formatCostUsd(summary.failed_cost)} wasted`}
          />
          <StatCard
            size="compact"
            accent="violet"
            label="Avg latency"
            value={`${numberFormatter.format(Math.round(summary.avg_latency))} ms`}
            icon={Clock}
            delta={computeDelta(summary.avg_latency, prev.avg_latency, false)}
            hint={`p95 ${numberFormatter.format(Math.round(summary.p95_latency))} ms · p99 ${numberFormatter.format(Math.round(summary.p99_latency))} ms`}
          />
          <StatCard
            size="compact"
            accent="sky"
            label="Total tokens"
            value={compactFormatter.format(summary.total_tokens)}
            icon={Coins}
            delta={computeDelta(summary.total_tokens, prev.total_tokens)}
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
