"use client";

import * as React from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  type OnChangeFn,
  type PaginationState,
  type SortingState,
  type VisibilityState,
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
  SlidersHorizontal,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import {
  REQUEST_LOGS_ALL,
  RequestLogsFilterToolbar,
  type RequestLogsFilterState,
} from "@/components/dashboard/request-logs-filter-toolbar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DashboardFilterToolbarShell } from "@/components/dashboard/dashboard-filter-toolbar-shell";
import { DashboardPageFrame } from "@/components/dashboard/page-frame";
import { cn } from "@/lib/utils";
import {
  governanceTableCellClass,
  governanceTableHeadClass,
} from "../cost-governance/governance-table-primitives";
import {
  columns,
  type RequestLog,
  type RateLimitSnapshot,
  type RetryEvent,
  type ResponseScoreBreakdown,
} from "./columns";
import { RequestLogDetailSheet } from "./request-log-detail-sheet";

const PAGE_SIZES = [25, 50, 100] as const;
const DEFAULT_PAGE_SIZE = 25;

// Column-visibility preferences are persisted per-browser. Only hideable
// columns are stored; locked columns (started_at/provider/model/status/inspect)
// are immune by construction (see HIDEABLE_COLUMN_IDS sanitization below).
const COLUMN_VISIBILITY_STORAGE_KEY = "request-logs:column-visibility";

// Default visibility when the user has no saved preference. Columns listed as
// false start hidden but remain toggleable from the Columns menu; every other
// column is visible by default. The detailed token/id/error columns are hidden
// to keep the default table scannable — they're surfaced in the detail drawer.
const DEFAULT_COLUMN_VISIBILITY: VisibilityState = {
  routing: false,
  env: false,
  input_tokens: false,
  output_tokens: false,
  cached_input_tokens: false,
  reasoning_tokens: false,
  provider_request_id: false,
  error_message: false,
};

// The set of columns the user may hide — derived from the column defs so it
// stays in sync if columns change. A column's id is its explicit `id` or, for
// accessor columns, its `accessorKey` (TanStack's id-derivation rule). Used to
// sanitize persisted data so a corrupt/stale entry can never hide a locked
// column (started_at/provider/model/status/inspect set enableHiding: false).
const HIDEABLE_COLUMN_IDS = new Set(
  columns
    .filter((col) => col.enableHiding !== false)
    .map((col) =>
      "accessorKey" in col && col.accessorKey
        ? String(col.accessorKey)
        : col.id,
    )
    .filter((id): id is string => Boolean(id)),
);

// Keep only the visibility entries for columns that are actually hideable.
function sanitizeVisibility(state: VisibilityState): VisibilityState {
  const result: VisibilityState = {};
  for (const [id, visible] of Object.entries(state)) {
    if (HIDEABLE_COLUMN_IDS.has(id)) result[id] = visible;
  }
  return result;
}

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
type FilterState = RequestLogsFilterState;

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
  customer_user_id: string;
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
    provider: provider === "openai" || provider === "anthropic" ? provider : REQUEST_LOGS_ALL,
    status:   status   === "ok"    || status   === "error"      ? status   : REQUEST_LOGS_ALL,
    model:    params.get("model")   ?? "",
    env:      params.get("env")     ?? "",
    feature:  params.get("feature") ?? "",
    customer_user_id: params.get("customer_user_id") ?? "",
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
    response_score: toNullableNumber(raw.response_score),
    response_score_breakdown:
      (raw.response_score_breakdown as ResponseScoreBreakdown | null) ?? null,
    response_scored_at: (raw.response_scored_at as string | null) ?? null,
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
  if (params.customer_user_id) url.set("customer_user_id", params.customer_user_id);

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

// Fetch a single log by id for deep-linking (e.g. "View in Request Logs" from
// the Hallucination page). The target row may not be on the page the list query
// has loaded, so it's fetched directly and normalized to the same shape.
async function fetchRequestLogById(id: string): Promise<RequestLog> {
  const res = await fetch(`/api/request-logs/${id}`, { cache: "no-store" });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load request log.");
  }
  return normalize((await res.json()) as Record<string, unknown>);
}

// ── Shared UI shells ──────────────────────────────────────────────────────────

function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="dashboard-surface overflow-hidden rounded-xl border border-border/50">
      {children}
    </div>
  );
}

function TableSkeleton() {
  return (
    <TableShell>
      <div className="h-10 border-b border-border bg-muted/50" />
      <div className="divide-y divide-border/60">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-3">
            {[32, 20, 44, 16, 24].map((w, j) => (
              <div
                key={j}
                className="h-3.5 animate-pulse rounded bg-muted"
                style={{ width: `${w * 4}px` }}
              />
            ))}
            <div className="ml-auto h-3.5 w-16 animate-pulse rounded bg-muted" />
          </div>
        ))}
      </div>
    </TableShell>
  );
}

function LoadingState() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <DashboardFilterToolbarShell>
        <div className="h-8 w-42 animate-pulse rounded-lg bg-muted" />
        <div className="h-8 w-42 animate-pulse rounded-lg bg-muted" />
        <div className="h-8 w-42 animate-pulse rounded-lg bg-muted" />
        <div className="h-8 w-44 animate-pulse rounded-lg bg-muted" />
        <div className="h-8 w-40 animate-pulse rounded-lg bg-muted" />
      </DashboardFilterToolbarShell>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <DashboardPageFrame width="full" density="compact" className="gap-3">
          <TableSkeleton />
        </DashboardPageFrame>
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <TableShell>
      <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/8 text-red-600 dark:text-red-400">
          <AlertCircle className="size-5" />
        </div>
        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-semibold text-foreground">
            Couldn&apos;t load request logs
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">{message}</p>
        </div>
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-1.5">
          <RotateCw className="size-3.5" />
          Try again
        </Button>
      </div>
    </TableShell>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 px-6 py-20 text-center">
      <div className="flex size-12 items-center justify-center rounded-xl border border-brand-border/50 bg-brand-subtle text-brand-strong">
        <Inbox className="size-5" />
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-sm font-semibold text-foreground">
          {filtered ? "No matching requests" : "No requests logged yet"}
        </p>
        <p className="max-w-xs text-sm text-muted-foreground">
          {filtered
            ? "Try adjusting your filters to broaden the search."
            : "Make a call through the gateway and it will appear here within seconds."}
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

  // ── Deep-link (?requestId=…) ────────────────────────────────────────────────
  // Opens the detail drawer for a specific request when arriving from elsewhere
  // (e.g. "View in Request Logs" on the Hallucination page). The id is captured
  // once on mount into local state, then consumed: the filter→URL sync effect
  // below rebuilds the query string from filters only, so requestId is stripped
  // from the address bar on first commit — leaving the URL exactly as it looks
  // after a manual open. Because the id lives in state (not re-read from the
  // URL), stripping it can't re-trigger this, and closing the drawer can't
  // re-open it. The target row may not be on the loaded page, so it's fetched
  // directly rather than looked up in `rows`.
  const [deepLinkId, setDeepLinkId] = React.useState<string | null>(
    () => searchParams.get("requestId"),
  );

  const deepLinkedLog = useQuery({
    queryKey: ["request-log", deepLinkId],
    queryFn: () => fetchRequestLogById(deepLinkId!),
    enabled: deepLinkId !== null,
    staleTime: Infinity,
  });

  // Open the drawer exactly once, when the fetch resolves. setSelected +
  // setDeepLinkId are batched into a single render (no blink), and clearing
  // deepLinkId disables the query so this never runs a second time.
  React.useEffect(() => {
    if (deepLinkId === null) return;
    if (deepLinkedLog.data) {
      setSelected(deepLinkedLog.data);
      setDeepLinkId(null);
    } else if (deepLinkedLog.isError) {
      toast.error(
        deepLinkedLog.error instanceof Error
          ? deepLinkedLog.error.message
          : "Failed to load request log.",
      );
      setDeepLinkId(null);
    }
  }, [deepLinkId, deepLinkedLog.data, deepLinkedLog.isError, deepLinkedLog.error]);

  // ── Filter state ──────────────────────────────────────────────────────────
  // Initialized from URL so that sharing/bookmarking a filtered view works.
  const [filters, setFilters] = React.useState<FilterState>(() =>
    initFilters(searchParams),
  );

  // Debounce text filter fields so the API isn't called on every keypress.
  // env is a Select (atomic click, no typing) so it's read directly — no debounce.
  const debouncedModel   = useDebounced(filters.model,   400);
  const debouncedFeature = useDebounced(filters.feature, 400);
  const debouncedCustomerUserId = useDebounced(filters.customer_user_id, 400);

  // Convert sentinel "all" back to "" for the API (empty string = no filter).
  const activeProvider = filters.provider === REQUEST_LOGS_ALL ? "" : filters.provider;
  const activeStatus   = filters.status   === REQUEST_LOGS_ALL ? "" : filters.status;

  const activeFilterCount = [
    filters.provider !== REQUEST_LOGS_ALL,
    filters.status !== REQUEST_LOGS_ALL,
    !!filters.model,
    !!filters.env,
    !!filters.feature,
    !!filters.customer_user_id,
  ].filter(Boolean).length;

  const hasActiveFilters = activeFilterCount > 0;

  const clearFilters = () =>
    setFilters({
      provider: REQUEST_LOGS_ALL,
      status: REQUEST_LOGS_ALL,
      model: "",
      env: "",
      feature: "",
      customer_user_id: "",
    });

  // Sync active filters to the URL so the view is bookmarkable/shareable.
  // Uses replace (not push) to avoid polluting browser history on every keystroke.
  React.useEffect(() => {
    const params = new URLSearchParams();
    if (activeProvider)    params.set("provider", activeProvider);
    if (activeStatus)      params.set("status",   activeStatus);
    if (debouncedModel)    params.set("model",     debouncedModel);
    if (filters.env)       params.set("env",       filters.env);
    if (debouncedFeature)  params.set("feature",   debouncedFeature);
    if (debouncedCustomerUserId) params.set("customer_user_id", debouncedCustomerUserId);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  // router and pathname are stable refs; eslint exhaustive-deps would flag them
  // but including them causes a re-run on every navigation — intentionally omit.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProvider, activeStatus, debouncedModel, filters.env, debouncedFeature, debouncedCustomerUserId]);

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
  }, [activeProvider, activeStatus, debouncedModel, filters.env, debouncedFeature, debouncedCustomerUserId]);

  // ── Column visibility ───────────────────────────────────────────────────────
  // The saved preference is read synchronously in the initializer so the very
  // first render already reflects it — there is no default-then-load step that a
  // persist effect could clobber. Defaults are merged underneath so columns
  // added after a preference was saved fall back to their default visibility.
  // Safe to touch localStorage here: this component is client-only (it sits
  // behind a Suspense boundary because of useSearchParams), so it never renders
  // on the server and there is no hydration mismatch to guard against.
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>(
    () => {
      if (typeof window === "undefined") return DEFAULT_COLUMN_VISIBILITY;
      try {
        const stored = window.localStorage.getItem(COLUMN_VISIBILITY_STORAGE_KEY);
        if (!stored) return DEFAULT_COLUMN_VISIBILITY;
        const parsed = JSON.parse(stored) as VisibilityState;
        return { ...DEFAULT_COLUMN_VISIBILITY, ...sanitizeVisibility(parsed) };
      } catch {
        console.warn(
          "[request-logs] Ignoring malformed column-visibility preference.",
        );
        return DEFAULT_COLUMN_VISIBILITY;
      }
    },
  );

  // Persist on change. The first run writes the just-loaded value straight back,
  // which is idempotent — no risk of overwriting the saved preference.
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(
      COLUMN_VISIBILITY_STORAGE_KEY,
      JSON.stringify(sanitizeVisibility(columnVisibility)),
    );
  }, [columnVisibility]);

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
    customer_user_id: debouncedCustomerUserId,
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
  const { data: facets, isPending: facetsLoading } = useQuery({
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
    state: { sorting, pagination, columnVisibility },
    onSortingChange,
    onPaginationChange,
    onColumnVisibilityChange: setColumnVisibility,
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
      <div className="flex h-full min-h-0 flex-col">
        <RequestLogsFilterToolbar
          filters={filters}
          onFiltersChange={setFilters}
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          envOptions={envOptions}
          facetsLoading={facetsLoading}
          activeProvider={activeProvider}
          activeStatus={activeStatus}
          debouncedModel={debouncedModel}
          debouncedFeature={debouncedFeature}
          debouncedCustomerUserId={debouncedCustomerUserId}
        />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <DashboardPageFrame width="full" density="compact" className="gap-0">
            <ErrorState
              message={
                error instanceof Error
                  ? error.message
                  : "Failed to load request logs."
              }
              onRetry={() => refetch()}
            />
          </DashboardPageFrame>
        </div>
      </div>
    );
  }

  const toolbarActions = (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 gap-1.5">
            <SlidersHorizontal className="size-3.5" />
            Columns
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {table
            .getAllColumns()
            .filter((column) => column.getCanHide())
            .map((column) => (
              <DropdownMenuCheckboxItem
                key={column.id}
                className="capitalize"
                checked={column.getIsVisible()}
                onCheckedChange={(value) => column.toggleVisibility(!!value)}
                onSelect={(e) => e.preventDefault()}
              >
                {typeof column.columnDef.header === "string"
                  ? column.columnDef.header
                  : column.id}
              </DropdownMenuCheckboxItem>
            ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-1.5"
        onClick={() => refetch()}
        disabled={isFetching}
        aria-label="Refresh"
      >
        <RotateCw className={cn("size-3.5", isFetching && "animate-spin")} />
        Refresh
      </Button>
    </>
  );

  return (
    <>
      <div className="flex h-full min-h-0 flex-col">
        <RequestLogsFilterToolbar
          filters={filters}
          onFiltersChange={setFilters}
          activeFilterCount={activeFilterCount}
          onClearFilters={clearFilters}
          envOptions={envOptions}
          facetsLoading={facetsLoading}
          isFetching={isFetching && !isPending}
          activeProvider={activeProvider}
          activeStatus={activeStatus}
          debouncedModel={debouncedModel}
          debouncedFeature={debouncedFeature}
          debouncedCustomerUserId={debouncedCustomerUserId}
          actions={toolbarActions}
        />

        <div className="min-h-0 flex-1 overflow-y-auto">
          <DashboardPageFrame width="full" density="compact" className="gap-3">
        <TableShell>
          <div
            className={cn(
              "overflow-x-auto transition-opacity duration-150",
              // Dim while a page/sort fetch is in flight, but keep the old rows
              // visible (keepPreviousData) so the UI doesn't flash.
              isFetching && "pointer-events-none opacity-60",
            )}
          >
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead className="sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      const canSort = header.column.getCanSort();
                      const sortDir = header.column.getIsSorted();
                      return (
                        <th
                          key={header.id}
                          className={cn(
                            governanceTableHeadClass,
                            "sticky top-0 z-10 border-b border-border/60 bg-muted/20 backdrop-blur-sm",
                            sortDir && "text-foreground",
                          )}
                        >
                          {header.isPlaceholder ? null : canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className={cn(
                                "group inline-flex w-full items-center justify-start gap-1 text-left transition-colors hover:text-brand-strong",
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
                    <td colSpan={table.getVisibleLeafColumns().length}>
                      <EmptyState filtered={hasActiveFilters} />
                    </td>
                  </tr>
                ) : (
                  table.getRowModel().rows.map((row) => {
                    return (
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
                        className={cn(
                          "group cursor-pointer outline-none transition-colors hover:bg-muted/20",
                          "focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand",
                        )}
                      >
                        {row.getVisibleCells().map((cell) => (
                            <td
                              key={cell.id}
                              className={cn(
                                governanceTableCellClass,
                                "border-b border-border/50 whitespace-nowrap",
                              )}
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext(),
                              )}
                            </td>
                          ))}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer: rows-per-page (left) · pagination (center) · range summary (right) */}
          <div className="grid grid-cols-1 items-center gap-3 border-t border-border bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground sm:grid-cols-3">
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

            {/* Center: pagination controls */}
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
          </DashboardPageFrame>
        </div>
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
