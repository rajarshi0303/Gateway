"use client";

import {
  Activity,
  AlertTriangle,
  Clock,
  Coins,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import { AnalyticsSection } from "./analytics-section";
import {
  type AnalyticsResponse,
  type Bucket,
  DimensionBreakdownChart,
  FailuresChart,
  LatencyTrendChart,
  RequestsOverTimeChart,
} from "./analytics-charts";
import { RateLimitPanel } from "./rate-limit-panel";
import { RateLimitedByProvider } from "./rate-limited-by-provider";
import { FailureIntelligencePanel } from "./failure-intelligence-panel";

const numberFormatter = new Intl.NumberFormat();
const compactFormatter = new Intl.NumberFormat(undefined, {
  notation: "compact",
});

export function RequestAnalyticsContent({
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
      <AnalyticsSection
        id="overview"
        title="Overview"
        description="Traffic, reliability, and performance for the selected range."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricOverviewCard
            label="Total requests"
            value={numberFormatter.format(summary.total_requests)}
            icon={Activity}
            iconClassName="bg-brand-subtle/70 text-brand-strong ring-1 ring-brand-border/40"
            hint="API traffic in the selected period"
          />
          <MetricOverviewCard
            label="Error rate"
            value={`${errorRate.toFixed(1)}%`}
            icon={AlertTriangle}
            iconClassName={
              errorRate >= 5
                ? "bg-destructive/10 text-destructive ring-1 ring-destructive/20"
                : errorRate >= 1
                  ? "bg-amber-500/8 text-amber-700 ring-1 ring-amber-500/15 dark:text-amber-400"
                  : "bg-muted/60 text-muted-foreground ring-1 ring-border/50"
            }
            valueClassName={
              errorRate >= 5
                ? "text-destructive"
                : errorRate >= 1
                  ? "text-amber-700 dark:text-amber-400"
                  : undefined
            }
            progress={errorRate}
            progressClassName={
              errorRate >= 5
                ? "bg-destructive"
                : errorRate >= 1
                  ? "bg-[var(--chart-warning)]"
                  : "bg-[var(--chart-success)]"
            }
            hint={`${numberFormatter.format(summary.error_count)} error${summary.error_count === 1 ? "" : "s"}`}
          />
          <MetricOverviewCard
            label="Avg latency"
            value={`${numberFormatter.format(Math.round(summary.avg_latency))} ms`}
            icon={Clock}
            iconClassName="bg-muted/60 text-muted-foreground ring-1 ring-border/50"
            hint={`P95 ${numberFormatter.format(Math.round(summary.p95_latency))} ms · P99 ${numberFormatter.format(Math.round(summary.p99_latency))} ms`}
          />
          <MetricOverviewCard
            label="Total tokens"
            value={compactFormatter.format(summary.total_tokens)}
            icon={Coins}
            iconClassName="bg-brand-subtle/50 text-brand ring-1 ring-brand-border/35"
            hint={`${cacheHitRate.toFixed(1)}% cached · ${compactFormatter.format(summary.cached_tokens)} tokens`}
          />
        </div>
      </AnalyticsSection>

      <AnalyticsSection
        id="volume"
        title="Volume breakdown"
        description="Request volume by provider, model, environment, or feature."
      >
        <DimensionBreakdownChart data={data} measure="requests" />
      </AnalyticsSection>

      <AnalyticsSection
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
      </AnalyticsSection>

      <FailureIntelligencePanel />

      <AnalyticsSection
        id="performance"
        title="Performance"
        description="Upstream latency over time."
      >
        <LatencyTrendChart data={data.timeseries} bucket={bucket} />
      </AnalyticsSection>
    </>
  );
}
