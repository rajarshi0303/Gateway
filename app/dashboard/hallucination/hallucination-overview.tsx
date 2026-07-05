"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Gauge,
  Percent,
  ScanSearch,
  ShieldAlert,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import type {
  HallucinationEvaluationsPage,
  HallucinationSettings,
} from "@/lib/validations/hallucination";

async function fetchStats(): Promise<HallucinationEvaluationsPage["stats"]> {
  const res = await fetch("/api/hallucination?page=1&pageSize=1", {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load evaluation stats.");
  const body = (await res.json()) as HallucinationEvaluationsPage;
  return body.stats;
}

function confidenceStyles(avg: number | null | undefined) {
  if (avg == null) {
    return {
      iconClassName: "bg-muted/60 text-muted-foreground",
      valueClassName: "text-muted-foreground",
      progressClassName: undefined,
    };
  }
  if (avg >= 70) {
    return {
      iconClassName: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      valueClassName: undefined,
      progressClassName: "bg-emerald-500",
    };
  }
  if (avg >= 40) {
    return {
      iconClassName: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      valueClassName: "text-amber-600 dark:text-amber-500",
      progressClassName: "bg-amber-500",
    };
  }
  return {
    iconClassName: "bg-red-500/10 text-red-600 dark:text-red-400",
    valueClassName: "text-red-600 dark:text-red-400",
    progressClassName: "bg-red-500",
  };
}

export function HallucinationOverview({
  settings,
}: {
  settings: HallucinationSettings;
}) {
  const { data: stats, isPending } = useQuery({
    queryKey: ["hallucination-stats"],
    queryFn: fetchStats,
    staleTime: 30_000,
  });

  const enabled = settings.enabled;
  const avg = stats?.avgConfidence;
  const high = stats?.high ?? 0;
  const evaluated = stats?.evaluated ?? 0;
  const highRiskPct = evaluated > 0 ? (high / evaluated) * 100 : 0;
  const confidence = confidenceStyles(enabled ? avg : null);

  const evaluatedValue = isPending ? "—" : evaluated.toLocaleString();
  const avgValue = isPending
    ? "—"
    : avg == null
      ? "—"
      : `${Math.round(avg)}%`;
  const highValue = isPending ? "—" : high.toLocaleString();

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricOverviewCard
        label="Sampling rate"
        value={enabled ? `${settings.sampleRate}%` : "Off"}
        icon={Percent}
        iconClassName={
          enabled
            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : "bg-muted/60 text-muted-foreground"
        }
        valueClassName={enabled ? undefined : "text-muted-foreground"}
        progress={enabled ? settings.sampleRate : undefined}
        progressClassName="bg-emerald-500"
        hint={
          enabled
            ? `Active · Share of successful responses evaluated by the judge`
            : "Inactive · Enable to start sampling responses"
        }
      />
      <MetricOverviewCard
        label="Evaluated"
        value={evaluatedValue}
        icon={Activity}
        iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
        hint="Total responses scored by hallucination detection"
      />
      <MetricOverviewCard
        label="Avg confidence"
        value={avgValue}
        icon={Gauge}
        iconClassName={confidence.iconClassName}
        valueClassName={confidence.valueClassName}
        progress={enabled && avg != null ? avg : undefined}
        progressClassName={confidence.progressClassName}
        hint="Higher scores mean more trustworthy responses"
      />
      <MetricOverviewCard
        label="High risk"
        value={highValue}
        icon={ShieldAlert}
        iconClassName={
          high > 0
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        }
        valueClassName={
          high > 0 ? "text-amber-600 dark:text-amber-500" : undefined
        }
        progress={evaluated > 0 && high > 0 ? highRiskPct : undefined}
        progressClassName="bg-amber-500"
        hint={
          stats && !isPending
            ? `${stats.low} low · ${stats.medium} med · Evaluations flagged as potentially hallucinated`
            : "Evaluations flagged as potentially hallucinated"
        }
      />
    </div>
  );
}

export function HallucinationPipelineNote() {
  return (
    <div className="overflow-hidden rounded-lg border border-border/60 bg-card shadow-sm">
      <div className="border-b border-border/50 bg-muted/20 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <ScanSearch className="size-3.5 text-muted-foreground" />
          <p className="text-xs font-semibold text-foreground">
            How evaluation works
          </p>
        </div>
        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
          Runs asynchronously after the response is returned — zero added latency,
          always on the platform model, never your provider quota.
        </p>
      </div>
    </div>
  );
}
