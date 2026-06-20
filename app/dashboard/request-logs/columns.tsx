"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn, formatCostUsd } from "@/lib/utils";

// One limiter's state from the normalized rate_limit snapshot (migration 015).
// resetAt is an absolute ISO timestamp (OpenAI durations + Anthropic RFC 3339
// are normalized server-side). Every field is optional — only present limiters
// are stored.
export type RateLimitWindow = {
  limit?: number;
  remaining?: number;
  resetAt?: string;
};

// Normalized rate-limit header snapshot captured from the upstream response.
export type RateLimitSnapshot = {
  requests?: RateLimitWindow;
  tokens?: RateLimitWindow;
  inputTokens?: RateLimitWindow;
  outputTokens?: RateLimitWindow;
  retryAfterSeconds?: number;
};

// One entry per retry attempt (migration 018). status is absent for
// network-level errors (ECONNRESET etc); delayMs is the actual backoff+jitter.
export type RetryEvent = {
  attempt: number;
  status?: number;
  delayMs: number;
};

export type RequestLog = {
  id: string;
  // started_at: when the gateway began handling the request.
  // latency_ms: AI/upstream processing time.
  started_at: string;
  provider: "openai" | "anthropic";
  model: string;
  status: "ok" | "error";
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cached_input_tokens: number;
  reasoning_tokens: number;
  cost_usd: number | null;
  latency_ms: number;
  provider_request_id: string | null;
  metadata: Record<string, string> | null;
  error_message: string | null;
  // Rate-limit intelligence (migration 015). provider_status_code is the
  // upstream HTTP status (e.g. 200, 429); null when no HTTP response reached
  // the gateway (timeout / disconnect / network error / preflight). error_type
  // is the normalized failure class (rate_limit, timeout, …); null on success.
  // rate_limit is the normalized header snapshot; null when none were sent.
  provider_status_code: number | null;
  error_type: string | null;
  rate_limit: RateLimitSnapshot | null;
  retry_count: number;
  retry_events: RetryEvent[] | null;
  // Intelligent-routing decision (backend migration 020). Populated only when
  // the caller sent model: "auto". requested_model is what they asked for
  // ("auto"); the resolved provider/model are the provider/model fields above.
  // routing_goal is "rule" when an org rule matched, else the applied goal.
  requested_model: string | null;
  routing_goal: string | null;
  routing_reason: string | null;
};

// Per-column layout hints consumed by the table renderer (right-align numerics,
// keep header label aligned with its cells). TanStack types are augmented so
// `meta.align` is type-checked at the column definition site.
declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    align?: "left" | "right";
    headerLabel?: string;
  }
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const numberFormatter = new Intl.NumberFormat();

function formatTokenCount(value: number): string {
  return value === 0 ? "—" : numberFormatter.format(value);
}

// Humanize an error_type token for display: "rate_limit" → "rate limit".
function formatErrorType(value: string): string {
  return value.replace(/_/g, " ");
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function relativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const s = Math.floor(diffMs / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return dateFormatter.format(new Date(isoString));
}

// Pull a single key out of the metadata jsonb for its own column. jsonb can
// hold non-string values, so coerce defensively rather than assuming a string.
function metadataValue(
  metadata: Record<string, string> | null,
  key: string,
): string | null {
  const value = metadata?.[key];
  if (value == null) return null;
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

// ── Presentational primitives ──────────────────────────────────────────────

const EmptyCell = () => (
  <span className="text-xs text-muted-foreground/50">—</span>
);

// A pill-style chip. Variants encode semantic meaning, not just decoration, so
// the eye can scan for trouble (red/amber) without reading every row.
function Chip({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 w-fit max-w-full items-center gap-1.5 truncate rounded-md border px-1.5 text-[11px] font-medium leading-none",
        className,
      )}
    >
      {children}
    </span>
  );
}

const Dot = ({ className }: { className?: string }) => (
  <span className={cn("size-1.5 shrink-0 rounded-full", className)} />
);

// Brand-consistent provider identity: neutral chip + a provider-keyed color dot
// so providers stay distinguishable without competing with the amber accent.
const PROVIDER_DOT: Record<string, string> = {
  openai: "bg-emerald-500",
  anthropic: "bg-orange-500",
};

function ProviderBadge({ provider }: { provider: string }) {
  return (
    <Chip className="border-border bg-muted/40 capitalize text-foreground">
      <Dot className={PROVIDER_DOT[provider] ?? "bg-zinc-400"} />
      {provider}
    </Chip>
  );
}

// Status semantics: ok → emerald, rate-limit/429 → amber (back-pressure, not a
// hard failure), everything else → red. The upstream HTTP code is shown on
// errors when we have it (far more actionable than a generic "error").
function StatusBadge({
  status,
  providerStatusCode,
  errorType,
}: {
  status: RequestLog["status"];
  providerStatusCode: number | null;
  errorType: string | null;
}) {
  const isOk = status === "ok";
  const isRateLimited =
    errorType === "rate_limit" || providerStatusCode === 429;

  const label = isOk
    ? "OK"
    : providerStatusCode != null
      ? String(providerStatusCode)
      : "error";

  const tone = isOk
    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
    : isRateLimited
      ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
      : "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400";

  const dot = isOk
    ? "bg-emerald-500"
    : isRateLimited
      ? "bg-amber-500"
      : "bg-red-500";

  const badge = (
    <Chip className={cn("tabular-nums", tone)}>
      <Dot className={dot} />
      {label}
    </Chip>
  );

  if (providerStatusCode == null) return badge;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{badge}</TooltipTrigger>
      <TooltipContent>HTTP {providerStatusCode}</TooltipContent>
    </Tooltip>
  );
}

// Latency tinting: keep most rows neutral, warn (amber) on the slow tail,
// flag (red) the egregious ones — same scan-for-trouble principle as status.
function latencyTone(ms: number): string {
  if (ms >= 10_000) return "text-red-600 dark:text-red-400";
  if (ms >= 3_000) return "text-amber-600 dark:text-amber-500";
  return "text-muted-foreground";
}

// Routing decision for model: "auto" requests. A "rule" match is highlighted
// (brand), a goal-based decision is neutral. The reason is shown on hover. Rows
// where routing didn't run (non-"auto") render an em dash.
function RoutingCell({
  requestedModel,
  goal,
  reason,
}: {
  requestedModel: string | null;
  goal: string | null;
  reason: string | null;
}) {
  if (requestedModel !== "auto" || !goal) return <EmptyCell />;

  const tone =
    goal === "rule"
      ? "border-brand-border bg-brand-subtle text-brand-strong dark:text-brand"
      : "border-border bg-muted/40 text-foreground";

  const chip = (
    <Chip className={cn("capitalize", tone)}>{goal.replace(/_/g, " ")}</Chip>
  );

  if (!reason) return chip;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{chip}</TooltipTrigger>
      <TooltipContent className="max-w-xs">{reason}</TooltipContent>
    </Tooltip>
  );
}

export const columns: ColumnDef<RequestLog>[] = [
  {
    accessorKey: "started_at",
    header: "Started",
    enableHiding: false,
    cell: ({ row }) => (
      <div className="flex flex-col gap-0.5">
        <span className="font-mono text-xs whitespace-nowrap text-foreground/80">
          {dateFormatter.format(new Date(row.original.started_at))}
        </span>
        <span className="text-[10px] text-muted-foreground/60">
          {relativeTime(row.original.started_at)}
        </span>
      </div>
    ),
  },
  {
    accessorKey: "provider",
    header: "Provider",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => <ProviderBadge provider={row.original.provider} />,
  },
  {
    accessorKey: "model",
    header: "Model",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-block max-w-[180px] truncate rounded-md bg-muted/50 px-1.5 py-0.5 align-middle font-mono text-[11px] text-foreground/90">
            {row.original.model}
          </span>
        </TooltipTrigger>
        <TooltipContent className="font-mono">
          {row.original.model}
        </TooltipContent>
      </Tooltip>
    ),
  },
  {
    id: "routing",
    header: "Routing",
    enableSorting: false,
    cell: ({ row }) => (
      <RoutingCell
        requestedModel={row.original.requested_model}
        goal={row.original.routing_goal}
        reason={row.original.routing_reason}
      />
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => (
      <StatusBadge
        status={row.original.status}
        providerStatusCode={row.original.provider_status_code}
        errorType={row.original.error_type}
      />
    ),
  },
  {
    accessorKey: "input_tokens",
    header: "Input",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums">
        {formatTokenCount(row.original.input_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "output_tokens",
    header: "Output",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums">
        {formatTokenCount(row.original.output_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "total_tokens",
    header: "Total tokens",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="font-mono text-xs font-medium tabular-nums">
        {formatTokenCount(row.original.total_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "cached_input_tokens",
    header: "Cached",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {formatTokenCount(row.original.cached_input_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "reasoning_tokens",
    header: "Reasoning",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums text-muted-foreground">
        {formatTokenCount(row.original.reasoning_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "cost_usd",
    header: "Cost",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span className="font-mono text-xs font-medium tabular-nums">
        {formatCostUsd(row.original.cost_usd)}
      </span>
    ),
  },
  {
    accessorKey: "latency_ms",
    header: "Latency",
    meta: { align: "right" },
    cell: ({ row }) => (
      <span
        className={cn(
          "font-mono text-xs tabular-nums",
          latencyTone(row.original.latency_ms),
        )}
      >
        {numberFormatter.format(row.original.latency_ms)} ms
      </span>
    ),
  },
  {
    accessorKey: "retry_count",
    header: "Retries",
    enableSorting: false,
    meta: { align: "right" },
    cell: ({ row }) => {
      const count = row.original.retry_count;
      if (count === 0) return <EmptyCell />;
      return (
        <span className="inline-flex h-5 items-center rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 font-mono text-[11px] font-medium tabular-nums text-amber-700 dark:text-amber-400">
          {count}
        </span>
      );
    },
  },
  {
    id: "env",
    accessorFn: (row) => metadataValue(row.metadata, "env"),
    header: "Env",
    // Derived from metadata jsonb — not server-sortable.
    enableSorting: false,
    cell: ({ getValue }) => {
      const value = getValue<string | null>();
      if (!value) return <EmptyCell />;
      return (
        <Chip className="border-border bg-muted/40 capitalize text-muted-foreground">
          {value}
        </Chip>
      );
    },
  },
  {
    id: "feature",
    accessorFn: (row) => metadataValue(row.metadata, "feature"),
    header: "Feature",
    // Derived from metadata jsonb — not server-sortable.
    enableSorting: false,
    cell: ({ getValue }) => {
      const value = getValue<string | null>();
      if (!value) return <EmptyCell />;
      return (
        <span className="font-mono text-xs text-foreground/80">{value}</span>
      );
    },
  },
  {
    accessorKey: "provider_request_id",
    header: "Request ID",
    enableSorting: false,
    cell: ({ row }) => {
      const id = row.original.provider_request_id;
      if (!id) return <EmptyCell />;
      return (
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="font-mono text-xs text-muted-foreground">
              {truncate(id, 14)}
            </span>
          </TooltipTrigger>
          <TooltipContent className="font-mono">{id}</TooltipContent>
        </Tooltip>
      );
    },
  },
  {
    accessorKey: "error_message",
    header: "Error",
    enableSorting: false,
    cell: ({ row }) => {
      const { error_type, error_message } = row.original;
      if (!error_type && !error_message) return <EmptyCell />;
      return (
        <div className="flex items-center gap-1.5">
          {error_type ? (
            <Chip className="border-red-500/25 bg-red-500/10 capitalize text-red-700 dark:text-red-400">
              {formatErrorType(error_type)}
            </Chip>
          ) : null}
          {error_message ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="max-w-[220px] truncate text-xs text-red-600/90 dark:text-red-400/90">
                  {error_message}
                </span>
              </TooltipTrigger>
              <TooltipContent className="max-w-sm">
                {error_message}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>
      );
    },
  },
  {
    id: "inspect",
    header: () => null,
    enableSorting: false,
    enableHiding: false,
    meta: { align: "right" },
    cell: () => (
      <ChevronRight className="ml-auto size-3.5 text-muted-foreground/0 transition-all duration-150 group-hover:text-brand-strong/70 group-focus-visible:text-brand-strong" />
    ),
  },
];
