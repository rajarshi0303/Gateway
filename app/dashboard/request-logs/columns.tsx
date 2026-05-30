"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";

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
};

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
    cell: ({ row }) => (
      <Badge
        variant={row.original.status === "ok" ? "secondary" : "destructive"}
      >
        {row.original.status}
      </Badge>
    ),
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
      const msg = row.original.error_message;
      if (!msg) return <span className="text-xs text-zinc-400">—</span>;
      return (
        <span
          className="text-xs text-red-600 dark:text-red-400"
          title={msg}
        >
          {truncate(msg, 50)}
        </span>
      );
    },
  },
];
