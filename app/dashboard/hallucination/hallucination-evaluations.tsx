"use client";

import { useState } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Activity, Gauge, ShieldAlert, ChevronLeft, ChevronRight, ChevronRight as ChevronRightIcon } from "lucide-react";

import { ProviderLogo } from "@/components/provider-logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import {
  RISK_LABELS,
  type HallucinationEvaluation,
  type HallucinationEvaluationsPage,
  type RiskLevel,
} from "@/lib/validations/hallucination";
import { HallucinationDetailSheet } from "./hallucination-detail-sheet";
import { TableRow } from "@/components/ui/table";
import {
  GovernanceDataTable,
  GovernanceStatusPill,
  GovernanceTimeCell,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "../cost-governance/governance-table-primitives";

const PAGE_SIZE = 25;

// Risk → pill tone. CONFIDENCE SEMANTICS: high confidence = trustworthy, so
// LOW risk is the good (emerald) end and HIGH risk is the bad (red) end.
const RISK_TONE: Record<RiskLevel, "success" | "warning" | "danger"> = {
  low: "success",
  medium: "warning",
  high: "danger",
};

// Confidence text tone — high confidence is trustworthy (emerald), low is a
// concern (red). Independent polarity from risk, applied to the score itself.
function confidenceTone(confidence: number): string {
  if (confidence >= 70) return "text-emerald-600 dark:text-emerald-400";
  if (confidence >= 40) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

async function fetchEvaluations(page: number): Promise<HallucinationEvaluationsPage> {
  const res = await fetch(`/api/hallucination?page=${page}&pageSize=${PAGE_SIZE}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load hallucination evaluations.");
  }
  return (await res.json()) as HallucinationEvaluationsPage;
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ElementType;
  label: string;
  value: React.ReactNode;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const iconTone =
    tone === "success"
      ? "text-emerald-500"
      : tone === "warning"
        ? "text-amber-500"
        : tone === "danger"
          ? "text-red-500"
          : "text-muted-foreground";
  const accent =
    tone === "success"
      ? "border-t-emerald-500"
      : tone === "warning"
        ? "border-t-amber-500"
        : tone === "danger"
          ? "border-t-destructive"
          : "border-t-brand/70";

  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-lg border border-t-2 border-border/60 bg-muted/30 px-3.5 py-3",
        accent,
      )}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={cn("size-3.5 shrink-0", iconTone)} />
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
      </div>
      <div className="font-mono text-lg font-semibold tabular-nums text-foreground">
        {value}
      </div>
    </div>
  );
}

export function HallucinationEvaluations() {
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<HallucinationEvaluation | null>(null);

  const { data, isPending, isError, error } = useQuery({
    queryKey: ["hallucination-evaluations", page],
    queryFn: () => fetchEvaluations(page),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  const stats = data?.stats;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="flex flex-col gap-5">
      {/* Summary stats */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <StatCard
          icon={Activity}
          label="Evaluated"
          value={isPending ? "—" : (stats?.evaluated ?? 0).toLocaleString()}
        />
        <StatCard
          icon={Gauge}
          label="Avg confidence"
          value={
            isPending
              ? "—"
              : stats?.avgConfidence == null
                ? "—"
                : `${Math.round(stats.avgConfidence)}/100`
          }
          tone={
            stats?.avgConfidence == null
              ? "default"
              : stats.avgConfidence >= 70
                ? "success"
                : stats.avgConfidence >= 40
                  ? "warning"
                  : "danger"
          }
        />
        <StatCard
          icon={ShieldAlert}
          label="High risk"
          value={isPending ? "—" : (stats?.high ?? 0).toLocaleString()}
          tone={stats && stats.high > 0 ? "danger" : "default"}
        />
        <StatCard
          icon={ShieldAlert}
          label="Low / Medium"
          value={
            isPending
              ? "—"
              : `${(stats?.low ?? 0).toLocaleString()} / ${(stats?.medium ?? 0).toLocaleString()}`
          }
        />
      </div>

      {/* Evaluations table */}
      {isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error instanceof Error ? error.message : "Failed to load evaluations."}
        </div>
      ) : isPending ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : (
        <>
          <GovernanceDataTable
            isEmpty={data.data.length === 0}
            emptyMessage="No evaluations yet. When hallucination detection is enabled, sampled responses will be judged and appear here."
            head={
              <>
                <TableHead className={governanceTableHeadClass}>Time</TableHead>
                <TableHead className={governanceTableHeadClass}>Model</TableHead>
                <TableHead className={governanceTableHeadClass}>Confidence</TableHead>
                <TableHead className={governanceTableHeadClass}>Risk</TableHead>
                <TableHead className={governanceTableHeadClass}>Explanation</TableHead>
                <TableHead className={governanceTableHeadClass} />
              </>
            }
          >
            {data.data.map((row) => (
              <TableRow
                key={row.id}
                onClick={() => setSelected(row)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(row);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`View request and response for ${row.model}`}
                className="group cursor-pointer border-border/50 transition-colors hover:bg-muted/20 focus-visible:bg-muted/30 focus-visible:outline-none"
              >
                <TableCell className={governanceTableCellClass}>
                  <GovernanceTimeCell iso={row.hallucination_evaluated_at} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <div className="flex items-center gap-2">
                    <ProviderLogo provider={row.provider} size={20} />
                    <span className="max-w-[200px] truncate font-mono text-sm text-foreground">
                      {row.model}
                    </span>
                  </div>
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <span
                    className={cn(
                      "font-mono text-sm font-semibold tabular-nums",
                      confidenceTone(row.hallucination_confidence),
                    )}
                  >
                    {row.hallucination_confidence}/100
                  </span>
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <GovernanceStatusPill
                    label={RISK_LABELS[row.hallucination_risk]}
                    tone={RISK_TONE[row.hallucination_risk]}
                  />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  {row.hallucination_explanation ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="block max-w-[360px] truncate text-sm text-muted-foreground">
                          {row.hallucination_explanation}
                        </span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-sm">
                        {row.hallucination_explanation}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="text-xs text-muted-foreground/50">—</span>
                  )}
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <ChevronRightIcon className="size-3.5 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground group-focus-visible:text-muted-foreground" />
                </TableCell>
              </TableRow>
            ))}
          </GovernanceDataTable>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs text-muted-foreground">
                Page {data.page} of {totalPages} · {data.total.toLocaleString()} evaluated
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <HallucinationDetailSheet
        evaluation={selected}
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}
