"use client";

import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  forecastResponseSchema,
  type ForecastModelItem,
  type ForecastProviderItem,
  type ForecastSnapshot,
} from "@/lib/validations/forecast";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

// Format a YYYY-MM-DD string as "12 Jun" without constructing a Date (avoids a
// timezone shift on the day boundary).
function formatDay(iso: string): string {
  const [, month, day] = iso.split("-");
  const idx = Number(month) - 1;
  const name = idx >= 0 && idx < 12 ? MONTHS[idx] : month;
  return `${Number(day)} ${name}`;
}

const CONFIDENCE_LABEL: Record<string, string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

const METHOD_LABEL: Record<string, string> = {
  runrate: "run-rate",
  trend: "trend",
};

type Status = "loading" | "ready" | "empty" | "error";

// Spend forecast — projected month-end cost vs. the monthly budget, plus
// provider and model breakdowns. Reads GET /api/budgets/forecast (the latest
// daily snapshot). As the dedicated page's primary content it renders explicit
// loading / empty / error states rather than self-hiding.
export function ForecastPanel() {
  const [status, setStatus] = useState<Status>("loading");
  const [snapshot, setSnapshot] = useState<ForecastSnapshot | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/budgets/forecast", { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setStatus("error");
          return;
        }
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
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === "loading") {
    return <MessageCard>Loading forecast…</MessageCard>;
  }
  if (status === "error") {
    return <MessageCard>Couldn&apos;t load the forecast right now. Try again shortly.</MessageCard>;
  }
  if (status === "empty" || !snapshot) {
    return (
      <MessageCard>
        No forecast yet. Forecasts are generated once a day, after your organization has
        recorded some usage in the current month. Check back after the next daily run.
      </MessageCard>
    );
  }

  const projected = snapshot.projected_eom_chosen ?? 0;
  const limit = snapshot.monthly_limit_usd;
  const pct = snapshot.projected_pct_of_budget;
  const overage = snapshot.projected_overage_usd ?? 0;
  const tone =
    pct == null ? "healthy" : pct >= 100 ? "exceeded" : pct >= 80 ? "near" : "healthy";

  // Highest threshold with a projected cross-date, for the callout.
  const crossEntries = Object.entries(snapshot.forecast_cross_dates).sort(
    (a, b) => Number(b[0]) - Number(a[0]),
  );
  const topCross = crossEntries[0];

  const providers = snapshot.breakdown.by_provider.filter((p) => p.spend_to_date > 0);
  const models = snapshot.breakdown.by_model.filter((m) => m.spend_to_date > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <TrendingUp className="size-4" />
          Spend forecast
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          Projected month-end spend ({METHOD_LABEL[snapshot.method ?? ""] ?? snapshot.method},{" "}
          {CONFIDENCE_LABEL[snapshot.confidence ?? ""] ?? snapshot.confidence}). A projection
          from usage so far — not actual spend. Updated daily.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Metric label="Projected month-end" value={usd(projected)} />
          <Metric label="Monthly budget" value={limit != null ? usd(limit) : "—"} />
          <Metric
            label="Projected usage"
            value={pct != null ? `${pct.toFixed(0)}%` : "—"}
          />
          <Metric
            label={overage > 0 ? "Projected overage" : "Projected headroom"}
            value={limit != null ? usd(Math.abs(overage)) : "—"}
          />
        </div>

        {limit != null && pct != null && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                tone === "exceeded"
                  ? "bg-red-500"
                  : tone === "near"
                  ? "bg-amber-500"
                  : "bg-emerald-500",
              )}
              style={{ width: `${Math.min(pct, 100)}%` }}
            />
          </div>
        )}

        {topCross && (
          <p
            className={cn(
              "rounded-md border px-3 py-2 text-sm",
              tone === "exceeded"
                ? "border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                : "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
            )}
          >
            Projected to reach <span className="font-semibold">{topCross[0]}%</span> of budget
            around <span className="font-semibold">{formatDay(topCross[1])}</span>.
          </p>
        )}

        {providers.length > 0 && (
          <BreakdownTable
            title="By provider"
            firstCol="Provider"
            rows={providers.map((p) => ({
              key: p.provider,
              name: p.provider,
              spend: p.spend_to_date,
              projected: p.projected_chosen,
            }))}
          />
        )}

        {models.length > 0 && (
          <BreakdownTable
            title="By model"
            firstCol="Model"
            rows={models.map((m) => ({
              key: m.model,
              name: m.model,
              spend: m.spend_to_date,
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
      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <th className="pb-2 font-medium">{firstCol}</th>
            <th className="pb-2 text-right font-medium">Spend so far</th>
            <th className="pb-2 text-right font-medium">Projected</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-border/60 last:border-0">
              <td className="py-2 text-foreground">{r.name}</td>
              <td className="py-2 text-right tabular-nums text-muted-foreground">
                {usd(r.spend)}
              </td>
              <td className="py-2 text-right tabular-nums text-foreground">
                {usd(r.projected)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MessageCard({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="py-8 text-center text-sm text-muted-foreground">
        {children}
      </CardContent>
    </Card>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-lg font-semibold text-foreground">{value}</p>
    </div>
  );
}
