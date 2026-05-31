"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";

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
};

// Humanize an error_type token for display: "rate_limit" → "rate limit".
function formatErrorType(value: string): string {
  return value.replace(/_/g, " ");
}

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const numberFormatter = new Intl.NumberFormat();

function formatCost(value: number | null): string {
  if (value == null) return "—";
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

function formatTokenCount(value: number): string {
  return value === 0 ? "—" : numberFormatter.format(value);
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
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

export const columns: ColumnDef<RequestLog>[] = [
  {
    accessorKey: "started_at",
    header: "Started",
    cell: ({ row }) => (
      <span className="font-mono text-xs text-zinc-700 dark:text-zinc-300">
        {dateFormatter.format(new Date(row.original.started_at))}
      </span>
    ),
  },
  {
    accessorKey: "provider",
    header: "Provider",
    cell: ({ row }) => (
      <Badge variant="outline" className="capitalize">
        {row.original.provider}
      </Badge>
    ),
  },
  {
    accessorKey: "model",
    header: "Model",
    cell: ({ row }) => (
      <span className="font-mono text-xs">{row.original.model}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const { status, provider_status_code } = row.original;
      const isOk = status === "ok";
      // On errors, show the upstream HTTP code (429/503/…) when we have it —
      // far more actionable than a generic "error". Falls back to "error" when
      // no HTTP response reached the gateway (timeout / disconnect / network).
      const label =
        isOk || provider_status_code == null
          ? status
          : String(provider_status_code);
      return (
        <Badge
          variant={isOk ? "secondary" : "destructive"}
          title={
            provider_status_code != null
              ? `HTTP ${provider_status_code}`
              : undefined
          }
        >
          {label}
        </Badge>
      );
    },
  },
  {
    accessorKey: "input_tokens",
    header: "Input",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums">
        {formatTokenCount(row.original.input_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "output_tokens",
    header: "Output",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums">
        {formatTokenCount(row.original.output_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "total_tokens",
    header: "Total",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums">
        {formatTokenCount(row.original.total_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "cached_input_tokens",
    header: "Cached",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
        {formatTokenCount(row.original.cached_input_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "reasoning_tokens",
    header: "Reasoning",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
        {formatTokenCount(row.original.reasoning_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "cost_usd",
    header: "Cost",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums">
        {formatCost(row.original.cost_usd)}
      </span>
    ),
  },
  {
    accessorKey: "latency_ms",
    header: "Latency",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
        {numberFormatter.format(row.original.latency_ms)} ms
      </span>
    ),
  },
  {
    id: "env",
    accessorFn: (row) => metadataValue(row.metadata, "env"),
    header: "Env",
    cell: ({ getValue }) => {
      const value = getValue<string | null>();
      if (!value) return <span className="text-xs text-zinc-400">—</span>;
      return (
        <Badge variant="outline" className="capitalize">
          {value}
        </Badge>
      );
    },
  },
  {
    id: "feature",
    accessorFn: (row) => metadataValue(row.metadata, "feature"),
    header: "Feature",
    cell: ({ getValue }) => {
      const value = getValue<string | null>();
      if (!value) return <span className="text-xs text-zinc-400">—</span>;
      return <span className="font-mono text-xs">{value}</span>;
    },
  },
  {
    accessorKey: "provider_request_id",
    header: "Request ID",
    enableSorting: false,
    cell: ({ row }) => {
      const id = row.original.provider_request_id;
      if (!id) return <span className="text-xs text-zinc-400">—</span>;
      return (
        <span
          className="font-mono text-xs text-zinc-500 dark:text-zinc-400"
          title={id}
        >
          {truncate(id, 14)}
        </span>
      );
    },
  },
  {
    accessorKey: "error_message",
    header: "Error",
    enableSorting: false,
    cell: ({ row }) => {
      const { error_type, error_message } = row.original;
      if (!error_type && !error_message) {
        return <span className="text-xs text-zinc-400">—</span>;
      }
      return (
        <div className="flex items-center gap-1.5">
          {error_type ? (
            <Badge
              variant="outline"
              className="border-red-200 text-red-700 dark:border-red-900 dark:text-red-300"
            >
              {formatErrorType(error_type)}
            </Badge>
          ) : null}
          {error_message ? (
            <span
              className="text-xs text-red-600 dark:text-red-400"
              title={error_message}
            >
              {truncate(error_message, 40)}
            </span>
          ) : null}
        </div>
      );
    },
  },
];
