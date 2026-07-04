"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ChevronRight } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ProviderLogo } from "@/components/provider-logo";
import { cn, formatCostUsd } from "@/lib/utils";
import {
  GovernanceStatusPill,
  GovernanceTimeCell,
} from "../cost-governance/governance-table-primitives";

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

// One scored component of the Response Score (backend migration 040). value is
// the 0–100 sub-score; weight is its relative contribution before
// re-normalization over the components present.
export type ResponseScoreComponent = {
  value: number;
  weight: number;
};

// The response_score_breakdown jsonb (backend src/scoring/response-score.ts).
// trustworthiness is present only when the request was sampled + judged; the
// blend re-normalizes over whatever components are present.
export type ResponseScoreBreakdown = {
  version: number;
  score: number;
  components: {
    reliability: ResponseScoreComponent;
    latency: ResponseScoreComponent;
    trustworthiness?: ResponseScoreComponent;
  };
  coverage: string[];
  inputs: {
    status: "ok" | "error";
    latencyMs: number;
    retryCount: number;
    hallucinationConfidence?: number;
  };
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
  // routing_goal is the applied policy goal (or input_token / budget_fallback).
  requested_model: string | null;
  routing_goal: string | null;
  routing_reason: string | null;
  // Response Score (backend migration 040). 0–100, HIGH = better. Null on
  // errored / blocked / unscored rows. The breakdown explains the components
  // that contributed; scored_at is when the score was last written.
  response_score: number | null;
  response_score_breakdown: ResponseScoreBreakdown | null;
  response_scored_at: string | null;
};

// Human labels for the breakdown's coverage keys (the raw component names).
export const RESPONSE_SCORE_COMPONENT_LABELS: Record<string, string> = {
  reliability: "Reliability",
  latency: "Latency",
  trustworthiness: "Trustworthiness",
};

// Per-column layout hints consumed by the table renderer. TanStack types are
// augmented so `meta.headerLabel` is type-checked at the column definition site.
declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    headerLabel?: string;
  }
}

const numberFormatter = new Intl.NumberFormat();

function formatTokenCount(value: number): string {
  return value === 0 ? "—" : numberFormatter.format(value);
}

function formatErrorType(value: string): string {
  return value.replace(/_/g, " ");
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function ProviderTypeCell({ provider }: { provider: string }) {
  return <ProviderLogo provider={provider} size={32} />;
}

function ModelCell({ model }: { model: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="max-w-[220px] truncate font-mono text-sm font-medium text-foreground">
          {model}
        </span>
      </TooltipTrigger>
      <TooltipContent className="font-mono">{model}</TooltipContent>
    </Tooltip>
  );
}

function RequestStatusCell({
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
    : isRateLimited
      ? "Rate limited"
      : providerStatusCode != null
        ? String(providerStatusCode)
        : "Error";

  const tone = isOk
    ? "success"
    : isRateLimited
      ? "warning"
      : "danger";

  const pill = <GovernanceStatusPill label={label} tone={tone} />;

  if (providerStatusCode == null) return pill;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">{pill}</span>
      </TooltipTrigger>
      <TooltipContent>HTTP {providerStatusCode}</TooltipContent>
    </Tooltip>
  );
}

// Pull a single key out of the metadata jsonb for its own column. jsonb can
// hold non-string values, so coerce defensively rather than assuming a string.
export function metadataValue(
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

// Latency tinting: keep most rows neutral, warn (amber) on the slow tail,
// flag (red) the egregious ones — same scan-for-trouble principle as status.
function latencyTone(ms: number): string {
  if (ms >= 10_000) return "text-red-600 dark:text-red-400";
  if (ms >= 3_000) return "text-amber-600 dark:text-amber-500";
  return "text-muted-foreground";
}

// Response Score badge tint — green (good) → neutral → amber → red, the same
// scan-for-trouble principle as status/latency. Score is 0–100, HIGH = better.
function scoreTone(score: number): string {
  if (score >= 80)
    return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  if (score >= 60) return "border-border bg-muted/40 text-foreground";
  if (score >= 40)
    return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-500";
  return "border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400";
}

// Per-response quality score (backend migration 040). Unscored rows (errors,
// output-blocked, preflight, older rows) render an em dash. The hover explains
// which signals contributed — a score from 2 signals reads lighter than one
// from all 3, so coverage is surfaced, not hidden.
function ResponseScoreCell({
  score,
  breakdown,
}: {
  score: number | null;
  breakdown: ResponseScoreBreakdown | null;
}) {
  if (score == null) return <EmptyCell />;

  const chip = (
    <Chip className={cn("tabular-nums", scoreTone(score))}>{score}</Chip>
  );

  const coverage = breakdown?.coverage?.length
    ? breakdown.coverage
        .map((c) => RESPONSE_SCORE_COMPONENT_LABELS[c] ?? c)
        .join(" + ")
    : null;
  if (!coverage) return chip;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{chip}</TooltipTrigger>
      <TooltipContent>Scored on {coverage}</TooltipContent>
    </Tooltip>
  );
}

// Routing decision for model: "auto" requests. The reason is shown on hover.
// Rows where routing didn't run (non-"auto") render an em dash.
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

  const chip = (
    <Chip className="border-border bg-muted/40 capitalize text-foreground">
      {goal.replace(/_/g, " ")}
    </Chip>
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
    accessorKey: "provider",
    header: "Type",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => <ProviderTypeCell provider={row.original.provider} />,
  },
  {
    accessorKey: "started_at",
    header: "Time",
    enableHiding: false,
    cell: ({ row }) => (
      <GovernanceTimeCell iso={row.original.started_at} />
    ),
  },
  {
    accessorKey: "model",
    header: "Model",
    enableSorting: false,
    enableHiding: false,
    cell: ({ row }) => (
      <ModelCell model={row.original.model} />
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
      <RequestStatusCell
        status={row.original.status}
        providerStatusCode={row.original.provider_status_code}
        errorType={row.original.error_type}
      />
    ),
  },
  {
    accessorKey: "input_tokens",
    header: "Input",
    cell: ({ row }) => (
      <span className="font-mono text-sm tabular-nums">
        {formatTokenCount(row.original.input_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "output_tokens",
    header: "Output",
    cell: ({ row }) => (
      <span className="font-mono text-sm tabular-nums">
        {formatTokenCount(row.original.output_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "total_tokens",
    header: "Total tokens",
    cell: ({ row }) => (
      <span className="font-mono text-sm font-medium tabular-nums">
        {formatTokenCount(row.original.total_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "cached_input_tokens",
    header: "Cached",
    cell: ({ row }) => (
      <span className="font-mono text-sm tabular-nums text-muted-foreground">
        {formatTokenCount(row.original.cached_input_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "reasoning_tokens",
    header: "Reasoning",
    cell: ({ row }) => (
      <span className="font-mono text-sm tabular-nums text-muted-foreground">
        {formatTokenCount(row.original.reasoning_tokens)}
      </span>
    ),
  },
  {
    accessorKey: "cost_usd",
    header: "Cost",
    cell: ({ row }) => (
      <span className="font-mono text-sm font-medium tabular-nums">
        {formatCostUsd(row.original.cost_usd)}
      </span>
    ),
  },
  {
    accessorKey: "latency_ms",
    header: "Latency",
    cell: ({ row }) => (
      <span
        className={cn(
          "font-mono text-sm tabular-nums",
          latencyTone(row.original.latency_ms),
        )}
      >
        {numberFormatter.format(row.original.latency_ms)} ms
      </span>
    ),
  },
  {
    accessorKey: "response_score",
    header: "Score",
    meta: { headerLabel: "Response score" },
    cell: ({ row }) => (
      <ResponseScoreCell
        score={row.original.response_score}
        breakdown={row.original.response_score_breakdown}
      />
    ),
  },
  {
    accessorKey: "retry_count",
    header: "Retries",
    enableSorting: false,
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
    id: "customer_user_id",
    accessorFn: (row) => metadataValue(row.metadata, "customer_user_id"),
    header: "Customer User ID",
    // Derived from metadata jsonb — not server-sortable.
    enableSorting: false,
    cell: ({ getValue }) => {
      const value = getValue<string | null>();
      if (!value) return <EmptyCell />;
      return (
        <span className="truncate font-mono text-xs text-foreground/80">
          {value}
        </span>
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
    cell: () => (
      <ChevronRight className="size-3.5 text-muted-foreground/0 transition-all duration-150 group-hover:text-brand-strong/70 group-focus-visible:text-brand-strong" />
    ),
  },
];
