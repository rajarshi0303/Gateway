"use client";

import { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

const METHOD_LABEL: Record<string, string> = {
  runrate: "run-rate",
  trend: "trend",
};

type Status = "loading" | "ready" | "empty" | "error";

function ForecastSkeleton({ embedded = false }: { embedded?: boolean }) {
  const inner = (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-4 w-2/3" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-2.5 w-full rounded-full" />
    </div>
  );

  if (embedded) return inner;

  return (
    <Card className="rounded-lg overflow-hidden border-border/60">
      <CardContent className="flex flex-col gap-5 pt-5">{inner}</CardContent>
    </Card>
  );
}

function PanelShell({
  children,
  embedded = false,
}: {
  children: React.ReactNode;
  embedded?: boolean;
}) {
  const inner = (
    <>
      <div className="flex size-10 items-center justify-center rounded-lg border border-border/60 bg-muted/40">
        <TrendingUp className="size-4 text-muted-foreground" />
      </div>
      {children}
    </>
  );

  if (embedded) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">{inner}</div>
    );
  }

  return (
    <Card className="rounded-lg overflow-hidden border-border/60 bg-card shadow-sm dark:bg-card">
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        {inner}
      </CardContent>
    </Card>
  );
}

export function ForecastPanel({
  enabled = true,
  embedded = false,
}: {
  enabled?: boolean;
  embedded?: boolean;
}) {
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

  if (status === "loading") return <ForecastSkeleton embedded={embedded} />;

  if (status === "error") {
    return (
      <PanelShell embedded={embedded}>
        <p className="text-sm font-medium text-foreground">
          Couldn&apos;t load the forecast
        </p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Something went wrong fetching projections. Refresh the page or try
          again shortly.
        </p>
      </PanelShell>
    );
  }

  if (status === "empty" || !snapshot) {
    return (
      <PanelShell embedded={embedded}>
        <p className="text-sm font-medium text-foreground">No forecast yet</p>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
          {enabled
            ? "Forecasts are generated once a day, after your organization has recorded usage in the current month. Check back after the next daily run."
            : "Enable budget enforcement and record usage this month — daily projections appear after the first forecast run."}
        </p>
      </PanelShell>
    );
  }

  const projected = snapshot.projected_eom_chosen ?? 0;
  const limit = snapshot.monthly_limit_usd;
  const pct = snapshot.projected_pct_of_budget;
  const overage = snapshot.projected_overage_usd ?? 0;
  const tone =
    pct == null ? "healthy" : pct >= 100 ? "exceeded" : pct >= 80 ? "near" : "healthy";
  const statStatus =
    tone === "exceeded" ? "critical" : tone === "near" ? "warning" : "ok";

  const crossEntries = Object.entries(snapshot.forecast_cross_dates).sort(
    (a, b) => Number(b[0]) - Number(a[0]),
  );
  const topCross = crossEntries[0];

  const providers = snapshot.breakdown.by_provider.filter((p) => p.spend_to_date > 0);
  const models = snapshot.breakdown.by_model.filter((m) => m.spend_to_date > 0);

  const content = (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {METHOD_LABEL[snapshot.method ?? ""] ?? snapshot.method},{" "}
          {CONFIDENCE_LABEL[snapshot.confidence ?? ""] ?? snapshot.confidence} — a
          projection from usage so far, not actual spend.
        </p>
        {!embedded ? (
          <Badge
            variant="outline"
            className="border-brand-border/50 bg-brand-subtle/50 text-[10px] font-semibold text-brand-strong"
          >
            Updated daily
          </Badge>
        ) : null}
      </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            size="compact"
            accent="amber"
            label="Projected month-end"
            value={usd(projected)}
            icon={TrendingUp}
            hint="Estimated spend by end of calendar month"
            status={statStatus}
          />
          <StatCard
            size="compact"
            accent="emerald"
            label="Monthly budget"
            value={limit != null ? usd(limit) : "—"}
            icon={TrendingUp}
            hint="Configured cap for comparison"
          />
          <StatCard
            size="compact"
            accent="violet"
            label="Projected usage"
            value={pct != null ? `${pct.toFixed(0)}%` : "—"}
            icon={TrendingUp}
            hint="Projected percentage of budget"
            status={statStatus}
          />
          <StatCard
            size="compact"
            accent="sky"
            label={overage > 0 ? "Projected overage" : "Projected headroom"}
            value={limit != null ? usd(Math.abs(overage)) : "—"}
            icon={TrendingUp}
            hint={
              overage > 0
                ? "Estimated amount over budget at month-end"
                : "Estimated remaining budget at month-end"
            }
            status={overage > 0 ? statStatus : "ok"}
          />
        </div>

        {limit != null && pct != null && (
          <div className="flex flex-col gap-2 rounded-lg border border-border/50 bg-muted/10 px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Projected budget usage
              </span>
              <span
                className={cn(
                  "text-xs font-semibold tabular-nums",
                  tone === "exceeded"
                    ? "text-red-600 dark:text-red-400"
                    : tone === "near"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400",
                )}
              >
                {pct.toFixed(0)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  tone === "exceeded"
                    ? "bg-linear-to-r from-brand-strong via-[#DC3545] to-[#C62F3E]"
                    : tone === "near"
                      ? "bg-linear-to-r from-[#1DBF73] via-brand-strong to-[#B45309]"
                      : "bg-linear-to-r from-[#1DBF73] to-[#17A060]",
                )}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
          </div>
        )}

        {topCross && (
          <p
            className={cn(
              "rounded-lg border px-3.5 py-2.5 text-sm",
              tone === "exceeded"
                ? "border-red-300/60 bg-red-50/60 text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
                : "border-amber-300/60 bg-amber-50/60 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300",
            )}
          >
            Projected to reach{" "}
            <span className="font-semibold">{topCross[0]}%</span> of budget around{" "}
            <span className="font-semibold">{formatDay(topCross[1])}</span>.
          </p>
        )}

        {providers.length > 0 || models.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {providers.length > 0 ? (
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
            ) : null}
            {models.length > 0 ? (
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
            ) : null}
          </div>
        ) : null}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <Card className="relative overflow-hidden rounded-lg border border-brand-border/50 bg-card shadow-sm dark:border-border dark:bg-card">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand-strong/30 to-transparent dark:via-primary/40" />
      <CardContent className="flex flex-col gap-5 pt-5">{content}</CardContent>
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
    <div className="overflow-hidden rounded-lg border border-border/50">
      <div className="border-b border-border/50 bg-muted/20 px-4 py-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-[11px] font-semibold uppercase tracking-wider">
              {firstCol}
            </TableHead>
            <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider">
              Spend so far
            </TableHead>
            <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider">
              Projected
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.key}>
              <TableCell className="font-mono text-xs">{r.name}</TableCell>
              <TableCell className="text-right tabular-nums text-xs text-muted-foreground">
                {usd(r.spend)}
              </TableCell>
              <TableCell className="text-right tabular-nums text-xs font-medium">
                {usd(r.projected)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
