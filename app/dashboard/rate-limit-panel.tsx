"use client";

import { AlertTriangle, Gauge, ShieldCheck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { type AnalyticsResponse, type HeadroomRow } from "./analytics-charts";

const numberFormatter = new Intl.NumberFormat();
const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
});

function pct(remaining: number | null, limit: number | null): number | null {
  if (remaining == null || limit == null || limit <= 0) return null;
  return (remaining / limit) * 100;
}

type Severity = "critical" | "warning" | "ok";

function severityOf(values: Array<number | null>): Severity {
  const present = values.filter((v): v is number => v != null);
  if (present.length === 0) return "ok";
  const min = Math.min(...present);
  if (min < 10) return "critical";
  if (min < 25) return "warning";
  return "ok";
}

const SEVERITY_ICON: Record<Severity, string> = {
  critical: "text-red-600 dark:text-red-400",
  warning: "text-amber-600 dark:text-amber-400",
  ok: "text-emerald-600 dark:text-emerald-400",
};

const SEVERITY_ICON_BG: Record<Severity, string> = {
  critical: "bg-red-500/10",
  warning: "bg-amber-500/10",
  ok: "bg-emerald-500/10",
};

const SEVERITY_BADGE: Record<Severity, string> = {
  critical: "bg-red-500/10 text-red-600 dark:text-red-400",
  warning: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  ok: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

const SEVERITY_BAR: Record<Severity, string> = {
  critical: "bg-red-500",
  warning: "bg-amber-500",
  ok: "bg-emerald-500",
};

const SEVERITY_LABEL: Record<Severity, string> = {
  critical: "Critical",
  warning: "Warning",
  ok: "Healthy",
};

function LimiterBar({
  label,
  remaining,
  limit,
  severity,
}: {
  label: string;
  remaining: number | null;
  limit: number | null;
  severity: Severity;
}) {
  const percentage = pct(remaining, limit);
  if (percentage == null) return null;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">{label}</span>
        <span className="text-[11px] font-medium tabular-nums text-foreground">
          {percentage.toFixed(0)}%
          <span className="ml-1 font-normal text-muted-foreground">
            ({numberFormatter.format(remaining!)} /{" "}
            {numberFormatter.format(limit!)})
          </span>
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C2340]/90 dark:bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            SEVERITY_BAR[severity],
          )}
          style={{ width: `${Math.min(percentage, 100)}%` }}
        />
      </div>
    </div>
  );
}

function HeadroomCard({ row }: { row: HeadroomRow }) {
  const tpm = pct(row.tokens_remaining, row.tokens_limit);
  const rpm = pct(row.requests_remaining, row.requests_limit);
  const severity = severityOf([tpm, rpm]);
  const Icon =
    severity === "ok"
      ? ShieldCheck
      : severity === "warning"
        ? Gauge
        : AlertTriangle;

  return (
    <Card className="gap-0 border-border/60 bg-card py-0 shadow-sm">
      <CardContent className="flex flex-col gap-2.5 px-4 py-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <div
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md",
                SEVERITY_ICON_BG[severity],
              )}
            >
              <Icon className={cn("size-3.5", SEVERITY_ICON[severity])} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium capitalize text-foreground">
                {row.provider}
              </p>
              <p className="truncate font-mono text-[11px] text-muted-foreground">
                {row.model}
              </p>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
              SEVERITY_BADGE[severity],
            )}
          >
            {SEVERITY_LABEL[severity]}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <LimiterBar
            label="Tokens / min"
            remaining={row.tokens_remaining}
            limit={row.tokens_limit}
            severity={severity}
          />
          <LimiterBar
            label="Requests / min"
            remaining={row.requests_remaining}
            limit={row.requests_limit}
            severity={severity}
          />
          {tpm == null && rpm == null ? (
            <span className="text-[11px] text-muted-foreground">
              No limit headers reported yet.
            </span>
          ) : null}
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
          <span>
            Snapshot {timeFormatter.format(new Date(row.captured_at))}
          </span>
          {row.reset_at ? (
            <span>Resets {timeFormatter.format(new Date(row.reset_at))}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function RateLimitPanel({ data }: { data: AnalyticsResponse }) {
  const { headroom } = data;

  return (
    <Card className="gap-0 border-border/60 bg-card py-0 shadow-sm">
      <CardContent className="px-4 py-3.5">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-2">
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <Gauge className="size-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Rate-limit headroom
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                  Last hour of limit headers — independent of the selected range
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Models tracked
              </span>
              <span className="text-lg font-bold tabular-nums leading-none tracking-tight text-foreground">
                {numberFormatter.format(headroom.length)}
              </span>
            </div>
          </div>

          {headroom.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-3 text-[11px] leading-snug text-muted-foreground">
              No rate-limit headers observed in the last hour — headroom is
              unknown until the next proxied request returns limit headers.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {headroom.map((row) => (
                <HeadroomCard key={`${row.provider}-${row.model}`} row={row} />
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
