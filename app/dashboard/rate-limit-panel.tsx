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

// remaining / limit as a percentage, or null when either side is missing.
function pct(remaining: number | null, limit: number | null): number | null {
  if (remaining == null || limit == null || limit <= 0) return null;
  return (remaining / limit) * 100;
}

// Worst (lowest) headroom across the limiters a provider actually reported.
// <10% is critical, <25% is a warning, otherwise healthy.
type Severity = "critical" | "warning" | "ok";

function severityOf(values: Array<number | null>): Severity {
  const present = values.filter((v): v is number => v != null);
  if (present.length === 0) return "ok";
  const min = Math.min(...present);
  if (min < 10) return "critical";
  if (min < 25) return "warning";
  return "ok";
}

const SEVERITY_STYLES: Record<Severity, string> = {
  critical:
    "border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40",
  warning:
    "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30",
  ok: "",
};

const SEVERITY_TEXT: Record<Severity, string> = {
  critical: "text-red-700 dark:text-red-300",
  warning: "text-amber-700 dark:text-amber-300",
  ok: "text-muted-foreground",
};

function LimiterLine({
  label,
  remaining,
  limit,
  textClass,
}: {
  label: string;
  remaining: number | null;
  limit: number | null;
  textClass: string;
}) {
  const percentage = pct(remaining, limit);
  if (percentage == null) return null;
  return (
    <div className="flex items-baseline justify-between gap-2 text-xs">
      <span className="text-muted-foreground">{label} remaining</span>
      <span className={cn("font-medium tabular-nums", textClass)}>
        {percentage.toFixed(0)}%
        <span className="ml-1 font-normal text-muted-foreground">
          ({numberFormatter.format(remaining!)} / {numberFormatter.format(limit!)})
        </span>
      </span>
    </div>
  );
}

function HeadroomCard({ row }: { row: HeadroomRow }) {
  const tpm = pct(row.tokens_remaining, row.tokens_limit);
  const rpm = pct(row.requests_remaining, row.requests_limit);
  const severity = severityOf([tpm, rpm]);
  const Icon =
    severity === "ok" ? ShieldCheck : severity === "warning" ? Gauge : AlertTriangle;

  return (
    <Card className={cn("gap-3 py-4", SEVERITY_STYLES[severity])}>
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium capitalize">{row.provider}</span>
          <Icon className={cn("size-4", SEVERITY_TEXT[severity])} />
        </div>
        <div className="flex flex-col gap-1">
          <LimiterLine
            label="Tokens per minute"
            remaining={row.tokens_remaining}
            limit={row.tokens_limit}
            textClass={SEVERITY_TEXT[severity]}
          />
          <LimiterLine
            label="Requests per minute"
            remaining={row.requests_remaining}
            limit={row.requests_limit}
            textClass={SEVERITY_TEXT[severity]}
          />
          {tpm == null && rpm == null ? (
            <span className="text-xs text-muted-foreground">
              No limit headers reported.
            </span>
          ) : null}
        </div>
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>as of {timeFormatter.format(new Date(row.captured_at))}</span>
          {row.reset_at ? (
            <span>resets {timeFormatter.format(new Date(row.reset_at))}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function RateLimitPanel({ data }: { data: AnalyticsResponse }) {
  const { headroom } = data;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium text-black dark:text-zinc-50">
          Rate-limit headroom
        </h3>
        <p className="text-xs text-muted-foreground">
          Reflects the last hour, independent of the selected range.
        </p>
      </div>

      {headroom.length === 0 ? (
        <p className="rounded-md border border-border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
          No rate-limit headers observed in the last hour — current headroom is
          unknown until the next proxied request returns limit headers.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {headroom.map((row) => (
            <HeadroomCard key={row.provider} row={row} />
          ))}
        </div>
      )}
    </section>
  );
}
