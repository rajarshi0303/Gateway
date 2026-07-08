"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  Loader2,
  ScanSearch,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  RISK_LABELS,
  type HallucinationEvaluation,
  type HallucinationEvaluationsPage,
  type RiskLevel,
} from "@/lib/validations/hallucination";
import { HallucinationDetailSheet } from "./hallucination-detail-sheet";
import {
  GovernanceDataRow,
  GovernanceDataTable,
  GovernanceStatusPill,
  GovernanceTimeCell,
  GovernanceTypeIcon,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "../cost-governance/governance-table-primitives";

const PAGE_SIZES = [10, 25, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 25;

const PROVIDER_LABEL: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};

const RISK_TONE: Record<RiskLevel, "success" | "warning" | "danger"> = {
  low: "success",
  medium: "warning",
  high: "danger",
};

function confidenceTone(confidence: number): string {
  if (confidence >= 70) return "text-emerald-600 dark:text-emerald-400";
  if (confidence >= 40) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

async function fetchEvaluationsPage(
  page: number,
  pageSize: number,
): Promise<HallucinationEvaluationsPage> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const res = await fetch(`/api/hallucination?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load hallucination evaluations.");
  }
  return res.json() as Promise<HallucinationEvaluationsPage>;
}

function getPageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const pages = new Set([0, total - 1, current]);
  for (let d = -2; d <= 2; d++) {
    const p = current + d;
    if (p >= 0 && p < total) pages.add(p);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "…")[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push("…");
    result.push(sorted[i]);
  }
  return result;
}

function PageNumbers({
  pageIndex,
  pageCount,
  onPageChange,
  disabled,
}: {
  pageIndex: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) {
  return (
    <>
      {getPageNumbers(pageIndex, pageCount).map((item, i) =>
        item === "…" ? (
          <span
            key={`ellipsis-${i}`}
            className="w-7 text-center text-muted-foreground"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            disabled={disabled}
            onClick={() => onPageChange(item)}
            className={cn(
              "inline-flex size-7 items-center justify-center rounded-md text-xs font-medium transition-colors",
              item === pageIndex
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            {item + 1}
          </button>
        ),
      )}
    </>
  );
}

function ModelCell({ row }: { row: HallucinationEvaluation }) {
  const providerLabel = row.provider ? PROVIDER_LABEL[row.provider] : null;

  return (
    <div className="min-w-0">
      <p className="truncate font-mono text-sm font-medium text-foreground">
        {row.model}
      </p>
      {providerLabel ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{providerLabel}</p>
      ) : null}
    </div>
  );
}

function EvaluationsSectionHeader({
  total,
}: {
  total?: number | null;
}) {
  return (
    <CardContent className="px-4 py-3.5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-2">
          <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-subtle text-brand-strong">
            <ClipboardList className="size-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              Evaluations
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Confidence scores, risk levels, and judge explanations for sampled
              responses
            </p>
          </div>
        </div>

        {total != null && total > 0 ? (
          <div className="flex shrink-0 flex-col items-end gap-0.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Total
            </span>
            <span className="text-lg font-bold tabular-nums leading-none tracking-tight text-foreground">
              {total}
            </span>
          </div>
        ) : null}
      </div>
    </CardContent>
  );
}

function TableSkeleton() {
  return (
    <Card className="dashboard-surface gap-0 overflow-hidden border-border/50 py-0">
      <EvaluationsSectionHeader />
      <div className="border-t border-border/60">
        <div className="h-10 border-b border-border/60 bg-muted/40" />
        <div className="divide-y divide-border/50">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3.5">
              {[32, 20, 44, 16, 24].map((w, j) => (
                <div
                  key={j}
                  className="h-3 animate-pulse rounded-md bg-muted"
                  style={{ width: `${w * 4}px` }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function EmptyState() {
  return (
    <Card className="dashboard-surface gap-0 overflow-hidden border-border/50 py-0">
      <EvaluationsSectionHeader total={0} />
      <div className="border-t border-border/60">
        <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-border/60 bg-linear-to-br from-muted/40 to-background shadow-sm">
            <ScanSearch className="size-6 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-foreground">
              No evaluations yet
            </p>
            <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
              When hallucination detection is enabled, sampled responses will be
              judged asynchronously and appear here with confidence scores and
              risk levels.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center border-t border-border/50 bg-muted/10 px-5 py-3.5">
          <Link
            href="/dashboard/request-logs"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground transition-colors duration-200 hover:text-foreground"
          >
            Inspect full request history
            <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>
    </Card>
  );
}

export function HallucinationEvaluations() {
  const [pageIndex, setPageIndex] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);
  const [selected, setSelected] = React.useState<HallucinationEvaluation | null>(
    null,
  );

  const { data, isPending, isError, error, isFetching } = useQuery({
    queryKey: ["hallucination-evaluations", pageIndex, pageSize],
    queryFn: () => fetchEvaluationsPage(pageIndex + 1, pageSize),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

  if (isPending) return <TableSkeleton />;

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "Failed to load evaluations."}
      </div>
    );
  }

  const rows = data?.data ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  if (total === 0) return <EmptyState />;

  const rangeStart = pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, total);

  return (
    <>
      <Card className="dashboard-surface gap-0 overflow-hidden border-border/50 py-0">
        <EvaluationsSectionHeader total={total} />

        <div
          className={cn(
            "relative border-t border-border/60",
            isFetching && "opacity-70 transition-opacity duration-200",
          )}
        >
          {isFetching ? (
            <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full border border-border/60 bg-background/95 px-2.5 py-1 text-[10px] font-medium text-muted-foreground shadow-sm backdrop-blur-sm animate-in fade-in-0 duration-200">
              <Loader2 className="size-3 animate-spin" />
              Updating
            </div>
          ) : null}

          <GovernanceDataTable
            embedded
            isEmpty={rows.length === 0}
            emptyMessage="No evaluations on this page."
            head={
              <>
                <TableHead className={governanceTableHeadClass}>Type</TableHead>
                <TableHead className={governanceTableHeadClass}>Time</TableHead>
                <TableHead className={governanceTableHeadClass}>Model</TableHead>
                <TableHead className={governanceTableHeadClass}>
                  Confidence
                </TableHead>
                <TableHead className={governanceTableHeadClass}>
                  Explanation
                </TableHead>
                <TableHead className={governanceTableHeadClass}>Risk</TableHead>
              </>
            }
          >
            {rows.map((row) => (
              <GovernanceDataRow
                key={row.id}
                className="cursor-pointer focus-visible:bg-muted/30 focus-visible:outline-none"
                onClick={() => setSelected(row)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelected(row);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`View evaluation for ${row.model}`}
              >
                <TableCell className={governanceTableCellClass}>
                  <GovernanceTypeIcon icon={ScanSearch} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <GovernanceTimeCell iso={row.hallucination_evaluated_at} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <ModelCell row={row} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <span
                    className={cn(
                      "font-mono text-sm font-semibold tabular-nums",
                      confidenceTone(row.hallucination_confidence),
                    )}
                  >
                    {row.hallucination_confidence}%
                  </span>
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  {row.hallucination_explanation ? (
                    <span
                      className="block max-w-xs truncate text-sm text-foreground"
                      title={row.hallucination_explanation}
                    >
                      {row.hallucination_explanation}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <GovernanceStatusPill
                    label={RISK_LABELS[row.hallucination_risk]}
                    tone={RISK_TONE[row.hallucination_risk]}
                  />
                </TableCell>
              </GovernanceDataRow>
            ))}
          </GovernanceDataTable>
        </div>

        <div className="grid grid-cols-1 items-center gap-3 border-t border-border/60 bg-muted/15 px-4 py-3 text-xs text-muted-foreground sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <span>Rows</span>
            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                setPageSize(Number(value));
                setPageIndex(0);
              }}
            >
              <SelectTrigger size="sm" className="h-7 w-18">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZES.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setPageIndex((p) => Math.max(p - 1, 0))}
              disabled={pageIndex === 0 || isFetching}
            >
              <ChevronLeft className="size-3.5" /> Previous
            </Button>
            <PageNumbers
              pageIndex={pageIndex}
              pageCount={totalPages}
              onPageChange={setPageIndex}
              disabled={isFetching}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setPageIndex((p) => Math.min(p + 1, totalPages - 1))
              }
              disabled={pageIndex >= totalPages - 1 || isFetching}
            >
              Next <ChevronRight className="size-3.5" />
            </Button>
          </div>

          <div className="flex items-center justify-end gap-3 sm:justify-end">
            <span className="tabular-nums">
              Showing{" "}
              <span className="font-medium text-foreground">
                {rangeStart}–{rangeEnd}
              </span>{" "}
              of{" "}
              <span className="font-medium text-foreground">{total}</span>{" "}
              evaluations
            </span>
            <Link
              href="/dashboard/request-logs"
              className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-brand-strong"
            >
              Request logs
              <ExternalLink className="size-3" />
            </Link>
          </div>
        </div>
      </Card>

      <HallucinationDetailSheet
        evaluation={selected}
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </>
  );
}
