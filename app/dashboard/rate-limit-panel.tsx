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

const SEVERITY_CARD: Record<Severity, string> = {
  critical: "border-red-300/70 dark:border-red-900/60",
  warning: "border-amber-300/70 dark:border-amber-900/50",
  ok: "",
};

const SEVERITY_ACCENT: Record<Severity, string> = {
  critical: "bg-red-500",
  warning: "bg-amber-400 dark:bg-amber-500",
  ok: "",
};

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
  critical:
    "border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300",
  warning:
    "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
  ok: "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
};

const SEVERITY_BAR: Record<Severity, string> = {
  critical: "bg-red-500",
  warning: "bg-amber-400",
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
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="font-mono text-xs font-medium tabular-nums text-foreground">
          {percentage.toFixed(0)}%
          <span className="ml-1 font-normal text-muted-foreground/70">
            ({numberFormatter.format(remaining!)} /{" "}
            {numberFormatter.format(limit!)})
          </span>
        </span>
      </div>
      {/* Progress bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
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
    <Card
      className={cn(
        "relative overflow-hidden gap-0 py-4",
        SEVERITY_CARD[severity],
      )}
    >
      {/* Left accent */}
      {severity !== "ok" && (
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[3px] rounded-l-[inherit]",
            SEVERITY_ACCENT[severity],
          )}
        />
      )}

      <CardContent
        className={cn("flex flex-col gap-3", severity !== "ok" && "pl-5")}
      >
        {/* Header row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold capitalize text-foreground">
              {row.provider}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {row.model}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                SEVERITY_BADGE[severity],
              )}
            >
              {SEVERITY_LABEL[severity]}
            </span>
            <div
              className={cn(
                "flex size-7 items-center justify-center rounded-lg",
                SEVERITY_ICON_BG[severity],
              )}
            >
              <Icon className={cn("size-3.5", SEVERITY_ICON[severity])} />
            </div>
          </div>
        </div>

        {/* Limiter bars */}
        <div className="flex flex-col gap-2.5">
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
          {tpm == null && rpm == null && (
            <span className="text-xs text-muted-foreground">
              No limit headers reported yet.
            </span>
          )}
        </div>

        {/* Footer timestamps */}
        <div className="flex items-center justify-between text-[11px] text-muted-foreground/70">
          <span>
            snapshot at {timeFormatter.format(new Date(row.captured_at))}
          </span>
          {row.reset_at && (
            <span>
              resets {timeFormatter.format(new Date(row.reset_at))}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function RateLimitPanel({ data }: { data: AnalyticsResponse }) {
  const { headroom } = data;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-start gap-2.5">
        <div className="mt-[3px] h-4 w-[3px] shrink-0 rounded-sm bg-primary" />
        <div className="flex flex-col gap-0.5">
          <h3 className="text-[13px] font-semibold text-foreground">
            Rate-limit headroom
          </h3>
          <p className="text-xs text-muted-foreground">
            Reflects the last hour, independent of the selected range.
          </p>
        </div>
      </div>

      {headroom.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-4 text-sm text-muted-foreground">
          No rate-limit headers observed in the last hour — headroom is unknown
          until the next proxied request returns limit headers.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {headroom.map((row) => (
            <HeadroomCard key={`${row.provider}-${row.model}`} row={row} />
          ))}
        </div>
      )}
    </section>
  );
}
