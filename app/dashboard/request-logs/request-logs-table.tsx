"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import {
  type SortingState,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  Inbox,
  RotateCw,
} from "lucide-react";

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
  columns,
  type RequestLog,
  type RateLimitSnapshot,
} from "./columns";
import { RequestLogDetailSheet } from "./request-log-detail-sheet";

// How many of the most recent rows we pull in one request. The table paginates
// this slice client-side; the API clamps anything larger.
const FETCH_LIMIT = 200;

const PAGE_SIZES = [25, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 25;

type RequestLogsResponse = {
  data: Array<Record<string, unknown>>;
  total: number;
  limit: number;
  offset: number;
};

function toNumber(value: unknown): number {
  const n = typeof value === "string" ? Number(value) : (value as number);
  return Number.isFinite(n) ? n : 0;
}

function toCost(value: unknown): number | null {
  if (value == null) return null;
  const n = typeof value === "string" ? Number(value) : (value as number);
  return Number.isFinite(n) ? n : null;
}

function toNullableNumber(value: unknown): number | null {
  if (value == null) return null;
  const n = typeof value === "string" ? Number(value) : (value as number);
  return Number.isFinite(n) ? n : null;
}

function normalize(raw: Record<string, unknown>): RequestLog {
  return {
    id: String(raw.id),
    started_at: String(raw.started_at),
    provider: raw.provider as RequestLog["provider"],
    model: String(raw.model),
    status: raw.status === "error" ? "error" : "ok",
    input_tokens: toNumber(raw.input_tokens),
    output_tokens: toNumber(raw.output_tokens),
    total_tokens: toNumber(raw.total_tokens),
    cached_input_tokens: toNumber(raw.cached_input_tokens),
    reasoning_tokens: toNumber(raw.reasoning_tokens),
    cost_usd: toCost(raw.cost_usd),
    latency_ms: toNumber(raw.latency_ms),
    provider_request_id: (raw.provider_request_id as string | null) ?? null,
    metadata: (raw.metadata as Record<string, string> | null) ?? null,
    error_message: (raw.error_message as string | null) ?? null,
    provider_status_code: toNullableNumber(raw.provider_status_code),
    error_type: (raw.error_type as string | null) ?? null,
    rate_limit: (raw.rate_limit as RateLimitSnapshot | null) ?? null,
  };
}

async function fetchRequestLogs(): Promise<RequestLog[]> {
  const res = await fetch(`/api/request-logs?limit=${FETCH_LIMIT}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? "Failed to load request logs.");
  }
  const json = (await res.json()) as RequestLogsResponse;
  return json.data.map(normalize);
}

// ── State shells (loading / error / empty) ──────────────────────────────────

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      {children}
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end">
        <div className="h-7 w-28 animate-pulse rounded-lg bg-muted" />
      </div>
      <TableShell>
        <div className="h-10 border-b border-border bg-muted/40" />
        <div className="divide-y divide-border">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 px-4 py-3">
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              <div className="h-4 w-20 animate-pulse rounded bg-muted" />
              <div className="h-4 w-40 animate-pulse rounded bg-muted" />
              <div className="ml-auto h-4 w-16 animate-pulse rounded bg-muted" />
              <div className="h-4 w-16 animate-pulse rounded bg-muted" />
            </div>
          ))}
        </div>
      </TableShell>
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <TableShell>
      <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
        <div className="flex size-11 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400">
          <AlertCircle className="size-5" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-foreground">
            Couldn&apos;t load request logs
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCw /> Try again
        </Button>
      </div>
    </TableShell>
  );
}

// Builds the page number list: always show first + last, up to 2 siblings
// around the current page, and "…" gaps in between.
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
}: {
  pageIndex: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <>
      {getPageNumbers(pageIndex, pageCount).map((item, i) =>
        item === "…" ? (
          <span key={`ellipsis-${i}`} className="w-7 text-center text-muted-foreground">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onPageChange(item)}
            className={cn(
              "flex size-7 items-center justify-center rounded-md text-xs font-medium transition-colors",
              item === pageIndex
                ? "bg-foreground text-background"
                : "hover:bg-muted text-muted-foreground hover:text-foreground",
            )}
            aria-current={item === pageIndex ? "page" : undefined}
          >
            {item + 1}
          </button>
        ),
      )}
    </>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
      <div className="flex size-11 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground">
        <Inbox className="size-5" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-foreground">
          No requests logged yet
        </p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Make a call through the gateway and it will appear here within
          seconds.
        </p>
      </div>
    </div>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────────

export function RequestLogsTable() {
  const [selected, setSelected] = React.useState<RequestLog | null>(null);
  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["request-logs"],
    queryFn: fetchRequestLogs,
  });

  if (isPending) return <LoadingState />;
  if (isError) {
    return (
      <ErrorState
        message={
          error instanceof Error
            ? error.message
            : "Failed to load request logs."
        }
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <>
      <LogsTable
        data={data}
        onRowClick={setSelected}
        onRefresh={() => refetch()}
        isRefreshing={isFetching}
      />
      <RequestLogDetailSheet
        log={selected}
        open={selected !== null}
        onOpenChange={(next) => {
          if (!next) setSelected(null);
        }}
      />
    </>
  );
}

function LogsTable({
  data,
  onRowClick,
  onRefresh,
  isRefreshing,
}: {
  data: RequestLog[];
  onRowClick: (row: RequestLog) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "started_at", desc: true },
  ]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: DEFAULT_PAGE_SIZE } },
  });

  const { pageIndex, pageSize } = table.getState().pagination;
  const pageCount = Math.max(table.getPageCount(), 1);
  const total = data.length;
  const rangeStart = total === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, total);

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex items-center justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Refresh"
        >
          <RotateCw className={cn(isRefreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {/* Table card */}
      <TableShell>
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-10">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sortDir = header.column.getIsSorted();
                    const align = header.column.columnDef.meta?.align;
                    return (
                      <th
                        key={header.id}
                        className={cn(
                          "h-10 border-b border-border bg-muted/60 px-3 align-middle text-[11px] font-semibold tracking-wide whitespace-nowrap text-muted-foreground uppercase backdrop-blur supports-backdrop-filter:bg-muted/50 first:pl-4 last:pr-4",
                          align === "right" ? "text-right" : "text-left",
                        )}
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            onClick={header.column.getToggleSortingHandler()}
                            className={cn(
                              "group inline-flex items-center gap-1 transition-colors hover:text-foreground",
                              align === "right" && "flex-row-reverse",
                            )}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {sortDir === "asc" ? (
                              <ArrowUp className="size-3 text-brand-strong" />
                            ) : sortDir === "desc" ? (
                              <ArrowDown className="size-3 text-brand-strong" />
                            ) : (
                              <ChevronsUpDown className="size-3 opacity-0 transition-opacity group-hover:opacity-50" />
                            )}
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length}>
                    <EmptyState />
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    tabIndex={0}
                    onClick={() => onRowClick(row.original)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onRowClick(row.original);
                      }
                    }}
                    className="group cursor-pointer outline-none transition-colors odd:bg-transparent even:bg-muted/30 hover:bg-brand-subtle focus-visible:bg-brand-subtle focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand"
                  >
                    {row.getVisibleCells().map((cell) => {
                      const align = cell.column.columnDef.meta?.align;
                      return (
                        <td
                          key={cell.id}
                          className={cn(
                            "border-b border-border/60 px-3 py-2.5 align-middle whitespace-nowrap first:pl-4 last:pr-4",
                            align === "right" && "text-right",
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer: rows (left) · pagination (center) · range summary (right) */}
        <div className="grid grid-cols-3 items-center border-t border-border bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground">
          {/* Left: rows-per-page */}
          <div className="flex items-center gap-2">
            <span>Rows</span>
            <Select
              value={String(pageSize)}
              onValueChange={(v) => table.setPageSize(Number(v))}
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

          {/* Center: pagination */}
          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="size-3.5" /> Previous
            </Button>

            <PageNumbers
              pageIndex={pageIndex}
              pageCount={pageCount}
              onPageChange={(p) => table.setPageIndex(p)}
            />

            <Button
              variant="ghost"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next <ChevronRight className="size-3.5" />
            </Button>
          </div>

          {/* Right: range summary */}
          <span className="text-right tabular-nums">
            {total === 0 ? (
              "No results"
            ) : (
              <>
                Showing{" "}
                <span className="font-medium text-foreground">
                  {rangeStart}–{rangeEnd}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground">{total}</span>{" "}
                requests
              </>
            )}
          </span>
        </div>
      </TableShell>
    </div>
  );
}
