"use client";

import { useEffect, useState } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  forecastResponseSchema,
  type ForecastSnapshot,
} from "@/lib/validations/forecast";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function formatDay(iso: string): string {
  const [, month, day] = iso.split("-");
  const idx = Number(month) - 1;
  const name = idx >= 0 && idx < 12 ? MONTHS[idx] : month;
  return `${Number(day)} ${name}`;
}

const CONFIDENCE_LABEL: Record<string, string> = {
  low:    "Low confidence",
  medium: "Medium confidence",
  high:   "High confidence",
};

const METHOD_LABEL: Record<string, string> = {
  runrate: "run-rate",
  trend:   "trend",
};

type Status = "loading" | "ready" | "empty" | "error";

export function ForecastPanel() {
  const [status, setStatus]     = useState<Status>("loading");
  const [snapshot, setSnapshot] = useState<ForecastSnapshot | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/budgets/forecast", { cache: "no-store" });
        if (!res.ok) { if (!cancelled) setStatus("error"); return; }
        const parsed = forecastResponseSchema.safeParse(await res.json());
        if (cancelled) return;
        if (!parsed.success) {
          setStatus("error");
        } else if (!parsed.data.data) {
          setStatus("empty");
        } else {
          setSnapshot(parsed.data.data);
          setStatus("ready");
        }
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (status === "loading") {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Loading forecast…
        </CardContent>
      </Card>
    );
  }
  if (status === "error") {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Couldn&apos;t load the forecast right now. Try again shortly.
        </CardContent>
      </Card>
    );
  }
  if (status === "empty" || !snapshot) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          No forecast yet. Forecasts are generated once a day, after your organization has
          recorded some usage in the current month. Check back after the next daily run.
        </CardContent>
      </Card>
    );
  }

  const projected = snapshot.projected_eom_chosen ?? 0;
  const limit     = snapshot.monthly_limit_usd;
  const pct       = snapshot.projected_pct_of_budget;
  const overage   = snapshot.projected_overage_usd ?? 0;
  const tone      = pct == null ? "healthy" : pct >= 100 ? "exceeded" : pct >= 80 ? "near" : "healthy";

  const crossEntries = Object.entries(snapshot.forecast_cross_dates).sort(
    (a, b) => Number(b[0]) - Number(a[0]),
  );
  const topCross = crossEntries[0];

  const providers = snapshot.breakdown.by_provider.filter((p) => p.spend_to_date > 0);
  const models    = snapshot.breakdown.by_model.filter((m) => m.spend_to_date > 0);

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 pt-5">
        {/* Methodology note */}
        <p className="text-xs text-muted-foreground">
          {METHOD_LABEL[snapshot.method ?? ""] ?? snapshot.method},{" "}
          {CONFIDENCE_LABEL[snapshot.confidence ?? ""] ?? snapshot.confidence} — a projection
          from usage so far, not actual spend. Updated daily.
        </p>

        {/* Metric cards */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <ForecastMetric label="Projected month-end" value={usd(projected)} tone={tone} />
          <ForecastMetric label="Monthly budget"      value={limit != null ? usd(limit) : "—"} />
          <ForecastMetric label="Projected usage"     value={pct != null ? `${pct.toFixed(0)}%` : "—"} tone={tone} />
          <ForecastMetric
            label={overage > 0 ? "Projected overage" : "Projected headroom"}
            value={limit != null ? usd(Math.abs(overage)) : "—"}
            tone={overage > 0 ? tone : undefined}
          />
        </div>

        {/* Progress bar */}
        {limit != null && pct != null && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Projected budget usage</span>
              <span className={cn(
                "text-xs font-semibold tabular-nums",
                tone === "exceeded" ? "text-red-600 dark:text-red-400" :
                tone === "near"     ? "text-amber-600 dark:text-amber-400" :
                "text-emerald-600 dark:text-emerald-400",
              )}>{pct.toFixed(0)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  tone === "exceeded" ? "bg-red-500" : tone === "near" ? "bg-amber-500" : "bg-emerald-500",
                )}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Cross-date callout */}
        {topCross && (
          <p className={cn(
            "rounded-lg border px-3.5 py-2.5 text-sm",
            tone === "exceeded"
              ? "border-red-300/60 bg-red-50/60 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
              : "border-amber-300/60 bg-amber-50/60 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300",
          )}>
            Projected to reach{" "}
            <span className="font-semibold">{topCross[0]}%</span> of budget around{" "}
            <span className="font-semibold">{formatDay(topCross[1])}</span>.
          </p>
        )}

        {/* Breakdowns */}
        {providers.length > 0 && (
          <BreakdownTable
            title="By provider"
            firstCol="Provider"
            rows={providers.map((p) => ({
              key:       p.provider,
              name:      p.provider,
              spend:     p.spend_to_date,
              projected: p.projected_chosen,
            }))}
          />
        )}

        {models.length > 0 && (
          <BreakdownTable
            title="By model"
            firstCol="Model"
            rows={models.map((m) => ({
              key:       m.model,
              name:      m.model,
              spend:     m.spend_to_date,
              projected: m.projected_chosen,
            }))}
          />
        )}
      </CardContent>
    </Card>
  );
}

type BreakdownRow = { key: string; name: string; spend: number; projected: number };

function BreakdownTable({
  title,
  firstCol,
  rows,
}: {
  title: string;
  firstCol: string;
  rows: BreakdownRow[];
}) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <th className="pb-2 font-semibold">{firstCol}</th>
            <th className="pb-2 text-right font-semibold">Spend so far</th>
            <th className="pb-2 text-right font-semibold">Projected</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/30">
              <td className="py-2.5 font-mono text-xs text-foreground">{r.name}</td>
              <td className="py-2.5 text-right tabular-nums text-xs text-muted-foreground">{usd(r.spend)}</td>
              <td className="py-2.5 text-right tabular-nums text-xs font-medium text-foreground">{usd(r.projected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ForecastMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "exceeded" | "near" | "healthy";
}) {
  return (
    <div className={cn(
      "flex flex-col gap-1 rounded-xl border px-4 py-3.5 transition-all",
      tone === "exceeded"
        ? "border-red-200/60 bg-red-50/50 dark:border-red-900/40 dark:bg-red-950/20"
        : tone === "near"
        ? "border-amber-200/60 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/20"
        : "border-border bg-card",
    )}>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className={cn(
        "mt-0.5 text-xl font-semibold tabular-nums",
        tone === "exceeded" ? "text-red-700 dark:text-red-400" :
        tone === "near"     ? "text-amber-700 dark:text-amber-400" :
        "text-foreground",
      )}>{value}</p>
    </div>
  );
}
