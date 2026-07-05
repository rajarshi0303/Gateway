"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Fingerprint,
  Hash,
  Loader2,
  Regex,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  TextSearch,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  GUARDRAIL_TYPE_LABELS,
  type GuardrailViolation,
  type GuardrailViolationsPage,
} from "@/lib/validations/guardrails";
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

const GUARDRAIL_META: Record<string, { icon: LucideIcon }> = {
  pii: { icon: Fingerprint },
  prompt_injection: { icon: ShieldAlert },
  keyword_blocking: { icon: TextSearch },
  max_input_tokens: { icon: Hash },
  content_moderation: { icon: ShieldBan },
  custom_regex: { icon: Regex },
};

const PROVIDER_LABEL: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};

async function fetchViolationsPage(
  page: number,
  pageSize: number,
): Promise<GuardrailViolationsPage> {
  const params = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
  });
  const res = await fetch(`/api/guardrails/violations?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load guardrail violations.");
  }
  return res.json() as Promise<GuardrailViolationsPage>;
}

function guardrailLabel(type: string): string {
  return GUARDRAIL_TYPE_LABELS[type] ?? type.replace(/_/g, " ");
}

function actionStatus(action: string): {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral" | "info";
} {
  switch (action) {
    case "block":
      return { label: "Blocked", tone: "danger" };
    case "mask":
      return { label: "Masked", tone: "warning" };
    case "warn":
      return { label: "Warning", tone: "warning" };
    case "detect":
      return { label: "Detected", tone: "info" };
    default:
      return {
        label: action.charAt(0).toUpperCase() + action.slice(1),
        tone: "neutral",
      };
  }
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

function GuardrailCell({ row }: { row: GuardrailViolation }) {
  return (
    <span className="truncate text-sm font-medium text-foreground">
      {guardrailLabel(row.guardrail_type)}
    </span>
  );
}

function ModelCell({ row }: { row: GuardrailViolation }) {
  if (!row.model) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }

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

function TableSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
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
  );
}

function EmptyState() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-2xl border border-emerald-200/60 bg-linear-to-br from-emerald-50 to-background shadow-sm dark:border-emerald-800/40 dark:from-emerald-950/30">
          <ShieldCheck className="size-6 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight text-foreground">
            No violations detected
          </p>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
            All requests passed your guardrail checks. Configure detection rules
            in the Configuration tab to start monitoring.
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
  );
}

export function GuardrailViolationsTable() {
  const [pageIndex, setPageIndex] = React.useState(0);
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);

  const { data, isPending, isError, error, isFetching } = useQuery({
    queryKey: ["guardrail-violations", pageIndex, pageSize],
    queryFn: () => fetchViolationsPage(pageIndex + 1, pageSize),
    placeholderData: keepPreviousData,
  });

  if (isPending) return <TableSkeleton />;

  if (isError) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-8 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "Failed to load violations."}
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
    <div className="flex flex-col gap-0 overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className={cn("relative", isFetching && "opacity-70 transition-opacity duration-200")}>
        {isFetching ? (
          <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full border border-border/60 bg-background/95 px-2.5 py-1 text-[10px] font-medium text-muted-foreground shadow-sm backdrop-blur-sm animate-in fade-in-0 duration-200">
            <Loader2 className="size-3 animate-spin" />
            Updating
          </div>
        ) : null}

        <GovernanceDataTable
          embedded
          isEmpty={rows.length === 0}
          emptyMessage="No violations on this page."
          head={
            <>
              <TableHead className={governanceTableHeadClass}>Type</TableHead>
              <TableHead className={governanceTableHeadClass}>Time</TableHead>
              <TableHead className={governanceTableHeadClass}>Guardrail</TableHead>
              <TableHead className={governanceTableHeadClass}>Model</TableHead>
              <TableHead className={governanceTableHeadClass}>Reason</TableHead>
              <TableHead className={governanceTableHeadClass}>Status</TableHead>
            </>
          }
        >
          {rows.map((row) => {
            const meta = GUARDRAIL_META[row.guardrail_type] ?? {
              icon: ShieldAlert,
            };
            const action = actionStatus(row.action);

            return (
              <GovernanceDataRow key={row.id}>
                <TableCell className={governanceTableCellClass}>
                  <GovernanceTypeIcon icon={meta.icon} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <GovernanceTimeCell iso={row.created_at} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <GuardrailCell row={row} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <ModelCell row={row} />
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <span
                    className="block max-w-xs truncate text-sm text-foreground"
                    title={row.reason}
                  >
                    {row.reason}
                  </span>
                </TableCell>
                <TableCell className={governanceTableCellClass}>
                  <GovernanceStatusPill
                    label={action.label}
                    tone={action.tone}
                  />
                </TableCell>
              </GovernanceDataRow>
            );
          })}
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
            violations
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
    </div>
  );
}
