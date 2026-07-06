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
            hint={`${numberFormatter.format(summary.error_count)} error${summary.error_count === 1 ? "" : "s"}`}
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
