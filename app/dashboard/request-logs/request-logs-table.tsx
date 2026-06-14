"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  flexRender,
  getCoreRowModel,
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
  X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { columns, type RequestLog, type RateLimitSnapshot, type RetryEvent } from "./columns";
import { RequestLogDetailSheet } from "./request-log-detail-sheet";

const PAGE_SIZES = [25, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 25;

// ── API types ────────────────────────────────────────────────────────────────

type RequestLogsResponse = {
  data: Array<Record<string, unknown>>;
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

// "all" is the sentinel value for "no filter applied" — Radix Select requires
// a non-empty string for every item value, so we can't use "".
const ALL = "all" as const;

type FilterState = {
  provider: string;  // "all" | "openai" | "anthropic"
  status:   string;  // "all" | "ok" | "error"
  model:    string;  // free-text substring
  env:      string;  // exact match against metadata.env
  feature:  string;  // exact match against metadata.feature
};

type FetchParams = {
  page:     number;       // 1-based
  pageSize: number;
  sort:     string;
  dir:      "asc" | "desc";
  provider: string;
  status:   string;
  model:    string;
  env:      string;
  feature:  string;
};

// Debounces a primitive value — used to delay API calls while the user is
// typing in text filter inputs, without blocking the UI from updating.
function useDebounced(value: string, ms: number): string {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

// Read initial filter state from URL search params. If a param is absent or
// unrecognised the field falls back to its "no filter" default.
function initFilters(params: ReturnType<typeof useSearchParams>): FilterState {
  const provider = params.get("provider");
  const status   = params.get("status");
  return {
    provider: provider === "openai" || provider === "anthropic" ? provider : ALL,
    status:   status   === "ok"    || status   === "error"      ? status   : ALL,
    model:    params.get("model")   ?? "",
    env:      params.get("env")     ?? "",
    feature:  params.get("feature") ?? "",
  };
}

// ── Normalizers ───────────────────────────────────────────────────────────────
// Coerce raw API values to the strict RequestLog shape. Every field is checked
// so a bad API response never reaches the table as undefined behaviour.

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
    retry_count: typeof raw.retry_count === "number" ? raw.retry_count : 0,
    retry_events: (raw.retry_events as RetryEvent[] | null) ?? null,
    requested_model: (raw.requested_model as string | null) ?? null,
    routing_goal: (raw.routing_goal as string | null) ?? null,
    routing_reason: (raw.routing_reason as string | null) ?? null,
  };
}

// ── Fetch ─────────────────────────────────────────────────────────────────────

async function fetchRequestLogs(
  params: FetchParams,
): Promise<{ rows: RequestLog[]; total: number; totalPages: number }> {
  const url = new URLSearchParams({
    page:     String(params.page),
    pageSize: String(params.pageSize),
    sort:     params.sort,
    dir:      params.dir,
  });
  // Only send filter params that are set — absent params mean "no filter" on
  // the server, keeping the query string clean when no filters are active.
  if (params.provider) url.set("provider", params.provider);
  if (params.status)   url.set("status",   params.status);
  if (params.model)    url.set("model",     params.model);
  if (params.env)      url.set("env",       params.env);
  if (params.feature)  url.set("feature",   params.feature);

  const res = await fetch(`/api/request-logs?${url.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load request logs.");
  }
  const json = (await res.json()) as RequestLogsResponse;
  return {
    rows: json.data.map(normalize),
    total: json.total,
    totalPages: json.totalPages,
  };
}

// ── Shared UI shells ──────────────────────────────────────────────────────────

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

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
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
          Make a call through the gateway and it will appear here within seconds.
        </p>
      </div>
    </div>
  );
}

// ── Pagination UI ─────────────────────────────────────────────────────────────
// Always show: first, last, current ±2, with "…" gaps in between.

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
            onClick={() => onPageChange(item)}
            className={cn(
              "flex size-7 items-center justify-center rounded-md text-xs font-medium transition-colors",
              item === pageIndex
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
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

// ── Main component ────────────────────────────────────────────────────────────
// All state that affects the query (page, pageSize, sort) lives here so it can
// key the React Query cache. Changing any of them triggers a real server fetch.

export function RequestLogsTable() {
  const searchParams = useSearchParams();
  const router      = useRouter();
  const pathname    = usePathname();

  const [selected, setSelected] = React.useState<RequestLog | null>(null);

  // ── Filter state ──────────────────────────────────────────────────────────
  // Initialized from URL so that sharing/bookmarking a filtered view works.
  const [filters, setFilters] = React.useState<FilterState>(() =>
    initFilters(searchParams),
  );

  // Debounce text filter fields so the API isn't called on every keypress.
  // env is a Select (atomic click, no typing) so it's read directly — no debounce.
  const debouncedModel   = useDebounced(filters.model,   400);
  const debouncedFeature = useDebounced(filters.feature, 400);

  // Convert sentinel "all" back to "" for the API (empty string = no filter).
  const activeProvider = filters.provider === ALL ? "" : filters.provider;
  const activeStatus   = filters.status   === ALL ? "" : filters.status;

  // Sync active filters to the URL so the view is bookmarkable/shareable.
  // Uses replace (not push) to avoid polluting browser history on every keystroke.
  React.useEffect(() => {
    const params = new URLSearchParams();
    if (activeProvider)    params.set("provider", activeProvider);
    if (activeStatus)      params.set("status",   activeStatus);
    if (debouncedModel)    params.set("model",     debouncedModel);
    if (filters.env)       params.set("env",       filters.env);
    if (debouncedFeature)  params.set("feature",   debouncedFeature);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  // router and pathname are stable refs; eslint exhaustive-deps would flag them
  // but including them causes a re-run on every navigation — intentionally omit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProvider, activeStatus, debouncedModel, filters.env, debouncedFeature]);

  // ── Pagination ────────────────────────────────────────────────────────────
  // pageIndex is 0-based in TanStack, converted to 1-based for the API.
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: DEFAULT_PAGE_SIZE,
  });

  // Reset to page 1 whenever the active filter set changes, so the user always
  // sees the first page of results rather than an empty/wrong page.
  React.useEffect(() => {
    setPagination(p => ({ ...p, pageIndex: 0 }));
  }, [activeProvider, activeStatus, debouncedModel, filters.env, debouncedFeature]);

  // ── Sorting ───────────────────────────────────────────────────────────────
  // Single-column, defaulting to newest-first.
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "started_at", desc: true },
  ]);

  const sort = sorting[0] ?? { id: "started_at", desc: true };

  const fetchParams: FetchParams = {
    page:     pagination.pageIndex + 1,   // API is 1-based
    pageSize: pagination.pageSize,
    sort:     sort.id,
    dir:      sort.desc ? "desc" : "asc",
    provider: activeProvider,
    status:   activeStatus,
    model:    debouncedModel,
    env:      filters.env,       // Select value — no debounce needed
    feature:  debouncedFeature,
  };

  const { data, isPending, isError, error, refetch, isFetching } = useQuery({
    // Every element of fetchParams is in the key so any change triggers a fetch.
    queryKey: ["request-logs", fetchParams],
    queryFn: () => fetchRequestLogs(fetchParams),
    // Hold the previous page on screen while the next one loads — prevents the
    // table from flashing back to the skeleton on every page/sort change.
    placeholderData: keepPreviousData,
  });

  // Distinct env values for the org — used to populate the env Select dropdown.
  // Long staleTime because env values (dev/staging/prod) change very rarely.
  const { data: facets } = useQuery({
    queryKey: ["request-logs-facets"],
    queryFn: async () => {
      const res = await fetch("/api/request-logs/facets");
      if (!res.ok) throw new Error("Failed to load filter options.");
      return res.json() as Promise<{ envs: string[] }>;
    },
    staleTime: 5 * 60 * 1000,
  });
  const envOptions = facets?.envs ?? [];

  // Sorting changes should always reset to page 1 — page 4 of the old sort
  // order is meaningless after the sort column changes.
  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    setSorting((prev) =>
      typeof updater === "function" ? updater(prev) : updater,
    );
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  // Page size changes also reset to page 1.
  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    setPagination((prev) => {
      const next =
        typeof updater === "function" ? updater(prev) : updater;
      // If only pageSize changed, reset to first page.
      if (next.pageSize !== prev.pageSize) {
        return { pageIndex: 0, pageSize: next.pageSize };
      }
      return next;
    });
  };

  const rows = data?.rows ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // TanStack is in manual mode — we drive it from server state, not internal
  // row models. pageCount comes from the API, not data.length.
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, pagination },
    onSortingChange,
    onPaginationChange,
    manualSorting: true,
    manualPagination: true,
    pageCount: totalPages,
    getCoreRowModel: getCoreRowModel(),
    // No getPaginationRowModel / getSortedRowModel — the server handles both.
  });

  const { pageIndex, pageSize } = pagination;
  const rangeStart = total === 0 ? 0 : pageIndex * pageSize + 1;
  const rangeEnd = Math.min((pageIndex + 1) * pageSize, total);

  // First load — nothing in cache yet.
  if (isPending) return <LoadingState />;

  // Hard error with nothing to fall back on (keepPreviousData handles transient
  // errors during a refetch by keeping the old page visible).
  if (isError && !data) {
    return (
      <ErrorState
        message={
          error instanceof Error ? error.message : "Failed to load request logs."
        }
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {/* Toolbar: filters (left) + refresh (right) */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Provider filter */}
          <Select
            value={filters.provider}
            onValueChange={(v) =>
              setFilters((prev) => ({ ...prev, provider: v }))
            }
          >
            <SelectTrigger size="sm" className="h-8 w-36">
              <SelectValue placeholder="All providers" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All providers</SelectItem>
              <SelectItem value="openai">OpenAI</SelectItem>
              <SelectItem value="anthropic">Anthropic</SelectItem>
            </SelectContent>
          </Select>

          {/* Status filter */}
          <Select
            value={filters.status}
            onValueChange={(v) =>
              setFilters((prev) => ({ ...prev, status: v }))
            }
          >
            <SelectTrigger size="sm" className="h-8 w-32">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All statuses</SelectItem>
              <SelectItem value="ok">OK</SelectItem>
              <SelectItem value="error">Error</SelectItem>
            </SelectContent>
          </Select>

          {/* Model filter — substring match */}
          <Input
            className="h-8 w-40 text-sm"
            placeholder="Model…"
            value={filters.model}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, model: e.target.value }))
            }
          />

          {/* Env filter — Select populated from the org's distinct env values */}
          <Select
            value={filters.env || ALL}
            onValueChange={(v) =>
              setFilters((prev) => ({ ...prev, env: v === ALL ? "" : v }))
            }
          >
            <SelectTrigger size="sm" className="h-8 w-28">
              <SelectValue placeholder="All envs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All envs</SelectItem>
              {envOptions.map((env) => (
                <SelectItem key={env} value={env}>
                  {env}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Feature filter — exact match against metadata.feature */}
          <Input
            className="h-8 w-36 text-sm"
            placeholder="Feature…"
            value={filters.feature}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, feature: e.target.value }))
            }
          />

          {/* Clear all filters — only visible when at least one is active */}
          {(filters.provider !== ALL ||
            filters.status   !== ALL ||
            filters.model               ||
            filters.env                 ||
            filters.feature) && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1 text-muted-foreground"
              onClick={() =>
                setFilters({
                  provider: ALL,
                  status:   ALL,
                  model:    "",
                  env:      "",
                  feature:  "",
                })
              }
            >
              <X className="size-3" />
              Clear
            </Button>
          )}

          {/* Refresh — pushed to the far right */}
          <Button
            variant="outline"
            size="sm"
            className="ml-auto h-8"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Refresh"
          >
            <RotateCw className={cn(isFetching && "animate-spin")} />
            Refresh
          </Button>
        </div>

        {/* Table */}
        <TableShell>
          <div
            className={cn(
              "overflow-x-auto transition-opacity duration-150",
              // Dim while a page/sort fetch is in flight, but keep the old rows
              // visible (keepPreviousData) so the UI doesn't flash.
              isFetching && "opacity-60 pointer-events-none",
            )}
          >
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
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
                            "h-10 border-b border-border bg-muted/60 px-3 align-middle text-[11px] font-semibold tracking-wide whitespace-nowrap uppercase first:pl-4 last:pr-4",
                            // Active sort column gets a subtle amber underline + foreground text
                            // so it's immediately obvious which column is driving the order.
                            sortDir
                              ? "text-brand-strong"
                              : "text-muted-foreground",
                            align === "right" ? "text-right" : "text-left",
                          )}
                        >
                          {header.isPlaceholder ? null : canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className={cn(
                                "group inline-flex items-center gap-1 transition-colors hover:text-brand-strong",
                                align === "right" && "flex-row-reverse",
                              )}
                            >
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext(),
                              )}
                              {sortDir === "asc" ? (
                                <ArrowUp className="size-3.5 shrink-0" />
                              ) : sortDir === "desc" ? (
                                <ArrowDown className="size-3.5 shrink-0" />
                              ) : (
                                <ChevronsUpDown className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-40" />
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
                {rows.length === 0 ? (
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
                      onClick={() => setSelected(row.original)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelected(row.original);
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
                onValueChange={(v) =>
                  onPaginationChange({ pageIndex: 0, pageSize: Number(v) })
                }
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
                disabled={!table.getCanPreviousPage() || isFetching}
              >
                <ChevronLeft className="size-3.5" /> Previous
              </Button>
              <PageNumbers
                pageIndex={pageIndex}
                pageCount={totalPages}
                onPageChange={(p) =>
                  setPagination((prev) => ({ ...prev, pageIndex: p }))
                }
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage() || isFetching}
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
