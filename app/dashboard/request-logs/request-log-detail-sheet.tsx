"use client";

import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/code-block";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type {
  RequestLog,
  RateLimitSnapshot,
  RateLimitWindow,
} from "./columns";

type PayloadResponse = {
  request_body: unknown;
  response_body: unknown;
};

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const numberFormatter = new Intl.NumberFormat();

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function formatCost(value: number | null): string {
  if (value == null) return "—";
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

function formatErrorType(value: string): string {
  return value.replace(/_/g, " ");
}

// "59 / 60 · resets 12:00:01" — remaining / limit, with the reset clock time
// when present. The snapshot stores resetAt as an absolute ISO timestamp.
function formatWindow(window: RateLimitWindow): string {
  const remaining =
    window.remaining != null ? numberFormatter.format(window.remaining) : "—";
  const limit = window.limit != null ? numberFormatter.format(window.limit) : "—";
  const base = `${remaining} / ${limit}`;
  if (!window.resetAt) return base;
  return `${base} · resets ${timeFormatter.format(new Date(window.resetAt))}`;
}

// Renders the normalized rate-limit snapshot captured at the response. Read-only
// awareness — the provider remains the source of truth. Hidden when empty.
function RateLimitSection({ snapshot }: { snapshot: RateLimitSnapshot }) {
  const windows = (
    [
      ["Requests left", snapshot.requests],
      ["Tokens left", snapshot.tokens],
      ["Input tokens left", snapshot.inputTokens],
      ["Output tokens left", snapshot.outputTokens],
    ] as Array<[string, RateLimitWindow | undefined]>
  ).filter((entry): entry is [string, RateLimitWindow] => entry[1] != null);

  if (windows.length === 0 && snapshot.retryAfterSeconds == null) return null;

  return (
    <>
      <Separator />
      <div className="flex flex-col gap-1.5">
        <h3 className="text-sm font-semibold text-foreground">
          Rate limit (at response)
        </h3>
        {windows.map(([label, window]) => (
          <MetaRow key={label} label={label} value={formatWindow(window)} />
        ))}
        {snapshot.retryAfterSeconds != null ? (
          <MetaRow
            label="Retry after"
            value={`${numberFormatter.format(snapshot.retryAfterSeconds)}s`}
          />
        ) : null}
      </div>
    </>
  );
}

async function fetchPayload(id: string): Promise<PayloadResponse> {
  const res = await fetch(`/api/request-logs/${id}/payload`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as
      | { error?: string }
      | null;
    throw new Error(body?.error ?? "Failed to load request payload.");
  }
  return (await res.json()) as PayloadResponse;
}

function MetaRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-mono tabular-nums text-foreground">
        {value}
      </span>
    </div>
  );
}

function PayloadBody({ body }: { body: unknown }) {
  if (body == null) {
    return (
      <p className="text-xs text-muted-foreground">Not captured.</p>
    );
  }
  return <CodeBlock language="json" code={JSON.stringify(body, null, 2)} />;
}

export function RequestLogDetailSheet({
  log,
  open,
  onOpenChange,
}: {
  log: RequestLog | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["request-log-payload", log?.id],
    queryFn: () => fetchPayload(log!.id),
    // Payloads are immutable once written — never needs refetching.
    staleTime: Infinity,
    enabled: open && !!log,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-3xl">
        {log ? (
          <>
            <SheetHeader className="gap-1.5">
              <SheetTitle className="font-mono text-sm">{log.model}</SheetTitle>
              <SheetDescription className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="outline" className="capitalize">
                  {log.provider}
                </Badge>
                <Badge
                  className={
                    log.status === "ok"
                      ? "border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400"
                  }
                >
                  {log.status === "ok"
                    ? "OK"
                    : (log.provider_status_code ?? "error")}
                </Badge>
                <span className="text-muted-foreground">
                  {dateFormatter.format(new Date(log.started_at))}
                </span>
              </SheetDescription>
            </SheetHeader>

            <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pb-6">
              <div className="flex flex-col gap-1.5">
                <MetaRow
                  label="Tokens (in / out / total)"
                  value={`${numberFormatter.format(log.input_tokens)} / ${numberFormatter.format(log.output_tokens)} / ${numberFormatter.format(log.total_tokens)}`}
                />
                <MetaRow label="Cost" value={formatCost(log.cost_usd)} />
                <MetaRow
                  label="Started"
                  value={dateFormatter.format(new Date(log.started_at))}
                />
                <MetaRow
                  label="Latency (AI/upstream)"
                  value={`${numberFormatter.format(log.latency_ms)} ms`}
                />
                {log.provider_status_code != null ? (
                  <MetaRow
                    label="HTTP status"
                    value={log.provider_status_code}
                  />
                ) : null}
                {log.error_type ? (
                  <MetaRow
                    label="Error type"
                    value={
                      <span className="text-red-600 dark:text-red-400">
                        {formatErrorType(log.error_type)}
                      </span>
                    }
                  />
                ) : null}
                {log.provider_request_id ? (
                  <MetaRow
                    label="Request ID"
                    value={log.provider_request_id}
                  />
                ) : null}
                {log.error_message ? (
                  <MetaRow
                    label="Error"
                    value={
                      <span className="text-red-600 dark:text-red-400">
                        {log.error_message}
                      </span>
                    }
                  />
                ) : null}
              </div>

              {log.rate_limit ? (
                <RateLimitSection snapshot={log.rate_limit} />
              ) : null}

              <Separator />

              {isPending ? (
                <div className="flex flex-col gap-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-32 w-full" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-32 w-full" />
                </div>
              ) : isError ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                  {error instanceof Error
                    ? error.message
                    : "Failed to load request payload."}
                </div>
              ) : data.request_body == null && data.response_body == null ? (
                <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                  No payload stored for this request. Payload logging was off
                  when it was made; enable it in Organization settings to
                  capture request and response bodies for future calls.
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      Request body
                    </h3>
                    <PayloadBody body={data.request_body} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-sm font-semibold text-foreground">
                      Response body
                    </h3>
                    <PayloadBody body={data.response_body} />
                  </div>
                </>
              )}
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
