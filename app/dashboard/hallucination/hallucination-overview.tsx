"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Gauge,
  Percent,
  ScanSearch,
  ShieldAlert,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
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

function confidenceStatus(
  avg: number | null | undefined,
): "ok" | "warning" | "critical" {
  if (avg == null) return "ok";
  if (avg >= 70) return "ok";
  if (avg >= 40) return "warning";
  return "critical";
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

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        size="compact"
        accent={enabled ? "emerald" : "indigo"}
        label="Sampling rate"
        value={enabled ? `${settings.sampleRate}%` : "Off"}
        icon={Percent}
        hint="Share of successful responses evaluated by the judge"
        delta={
          enabled
            ? { label: "Active", tone: "good" }
            : { label: "Inactive", tone: "neutral" }
        }
      />
      <StatCard
        size="compact"
        accent="sky"
        label="Evaluated"
        value={isPending ? "—" : (stats?.evaluated ?? 0).toLocaleString()}
        icon={Activity}
        hint="Total responses scored by hallucination detection"
      />
      <StatCard
        size="compact"
        accent="violet"
        label="Avg confidence"
        value={
          isPending
            ? "—"
            : avg == null
              ? "—"
              : `${Math.round(avg)}%`
        }
        icon={Gauge}
        hint="Higher scores mean more trustworthy responses"
        status={enabled ? confidenceStatus(avg) : "ok"}
      />
      <StatCard
        size="compact"
        accent={high > 0 ? "amber" : "emerald"}
        label="High risk"
        value={isPending ? "—" : high.toLocaleString()}
        icon={ShieldAlert}
        hint="Evaluations flagged as potentially hallucinated"
        status={high > 0 ? "warning" : "ok"}
        delta={
          stats && !isPending
            ? {
                label: `${stats.low} low · ${stats.medium} med`,
                tone: high > 0 ? "neutral" : "good",
              }
            : undefined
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
