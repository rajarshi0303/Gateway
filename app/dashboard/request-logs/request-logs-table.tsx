"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { DataTable } from "@/components/data-table";
import {
  columns,
  type RequestLog,
  type RateLimitSnapshot,
} from "./columns";
import { RequestLogDetailSheet } from "./request-log-detail-sheet";

// How many of the most recent rows we pull in one request. DataTable paginates
// this slice client-side (25/page); the API clamps anything larger.
const FETCH_LIMIT = 200;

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
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Failed to load request logs.");
  }
  const json = (await res.json()) as RequestLogsResponse;
  return json.data.map(normalize);
}

export function RequestLogsTable() {
  const [selected, setSelected] = useState<RequestLog | null>(null);
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["request-logs"],
    queryFn: fetchRequestLogs,
  });

  if (isPending) {
    return (
      <div className="flex flex-col gap-3">
        <div className="h-64 animate-pulse rounded-md border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/40" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
        {error instanceof Error ? error.message : "Failed to load request logs."}
      </div>
    );
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        emptyMessage="No requests logged yet. Make a call through the gateway to see it appear here."
        onRowClick={setSelected}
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
