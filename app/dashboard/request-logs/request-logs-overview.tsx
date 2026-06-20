"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  DollarSign,
  ScrollText,
  Zap,
} from "lucide-react";

import { StatCard, type StatDelta } from "@/components/dashboard/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCostUsd } from "@/lib/utils";
import type { AnalyticsResponse } from "../analytics-charts";

const numberFormatter = new Intl.NumberFormat();

async function fetchAnalytics24h(): Promise<AnalyticsResponse> {
  const res = await fetch("/api/analytics?range=24h", { cache: "no-store" });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load overview.");
  }
  return (await res.json()) as AnalyticsResponse;
}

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

function errorRate(total: number, errors: number): number {
  if (total === 0) return 0;
  return (errors / total) * 100;
}

export function RequestLogsSetupBanner() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <ScrollText className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Your request stream is ready
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Send traffic through the gateway — every call is logged with tokens,
              latency, cost, and routing decisions within seconds.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/playground"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-brand-border/60 bg-brand-subtle/40 px-3 py-2 text-xs font-medium text-brand-strong transition-colors hover:bg-brand-subtle/70"
        >
          Open playground
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <Skeleton key={i} className="h-[88px] rounded-xl" />
      ))}
    </div>
  );
}

export function RequestLogsOverview() {
  const { data, isPending, isError } = useQuery({
    queryKey: ["request-logs-overview", "24h"],
    queryFn: fetchAnalytics24h,
    staleTime: 60_000,
  });

  if (isPending) return <OverviewSkeleton />;
  if (isError || !data) return null;

  const { summary, summary_prev } = data;
  const hasTraffic = summary.total_requests > 0;
  const rate = errorRate(summary.total_requests, summary.error_count);
  const prevRate = errorRate(
    summary_prev.total_requests,
    summary_prev.error_count,
  );

  if (!hasTraffic) return <RequestLogsSetupBanner />;

  const latencyStatus =
    summary.p95_latency >= 10_000
      ? ("critical" as const)
      : summary.p95_latency >= 3_000
        ? ("warning" as const)
        : ("ok" as const);

  const errorStatus =
    rate >= 10 ? ("critical" as const) : rate >= 2 ? ("warning" as const) : ("ok" as const);

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        size="compact"
        accent="indigo"
        label="Requests (24h)"
        value={numberFormatter.format(summary.total_requests)}
        icon={Activity}
        hint="All gateway traffic in the last 24 hours"
        delta={computeDelta(
          summary.total_requests,
          summary_prev.total_requests,
          true,
        )}
      />
      <StatCard
        size="compact"
        accent="emerald"
        label="Spend (24h)"
        value={formatCostUsd(summary.total_cost)}
        icon={DollarSign}
        hint="Total upstream cost across all providers"
        delta={computeDelta(summary.total_cost, summary_prev.total_cost, false)}
      />
      <StatCard
        size="compact"
        accent="sky"
        label="Avg latency"
        value={`${numberFormatter.format(Math.round(summary.avg_latency))} ms`}
        icon={Clock}
        hint={`P95 ${numberFormatter.format(Math.round(summary.p95_latency))} ms`}
        status={latencyStatus}
        delta={computeDelta(
          summary.avg_latency,
          summary_prev.avg_latency,
          false,
        )}
      />
      <StatCard
        size="compact"
        accent="amber"
        label="Error rate"
        value={`${rate.toFixed(1)}%`}
        icon={rate > 0 ? AlertTriangle : Zap}
        hint={`${numberFormatter.format(summary.error_count)} failed in 24h`}
        status={errorStatus}
        delta={
          prevRate > 0 || rate > 0
            ? {
                label:
                  rate === prevRate
                    ? "unchanged vs prev"
                    : `${rate > prevRate ? "↑" : "↓"} ${Math.abs(rate - prevRate).toFixed(1)}pp`,
                tone:
                  rate < prevRate ? "good" : rate > prevRate ? "bad" : "neutral",
              }
            : { label: "Clean", tone: "good" }
        }
      />
    </div>
  );
}
