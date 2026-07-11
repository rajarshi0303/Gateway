"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CircleDollarSign,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  forecastResponseSchema,
  type ForecastSnapshot,
} from "@/lib/validations/forecast";
import {
  ForecastBreakdownLegend,
  ForecastBreakdownPanel,
  type ForecastBreakdownRow,
} from "./forecast-breakdown-bars";
import {
  BudgetUsageBar,
  OverviewFieldCard,
  PanelEmptyState,
  type SpendTone,
} from "./cost-governance-panel-primitives";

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

const TONE_PROGRESS_CLASS: Record<SpendTone, string> = {
  healthy: "bg-(--chart-success)",
  near: "bg-(--chart-warning)",
  exceeded: "bg-destructive",
};

const TONE_VALUE_CLASS: Record<SpendTone, string> = {
  healthy: "",
  near: "text-amber-700 dark:text-amber-400",
  exceeded: "text-destructive",
};

const TONE_ICON_CLASS: Record<SpendTone, string> = {
  healthy: "bg-brand-subtle/70 text-brand-strong ring-1 ring-brand-border/40",
  near: "bg-amber-500/8 text-amber-700 ring-1 ring-amber-500/15 dark:text-amber-400",
  exceeded: "bg-destructive/10 text-destructive ring-1 ring-destructive/20",
};

function ForecastAnalyticsShell({ children }: { children: React.ReactNode }) {
  return (
    <Card className="axion-card dashboard-surface gap-0 overflow-hidden border-border/50 py-0">
      {children}
    </Card>
  );
}

function ForecastAnalyticsEmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <ForecastAnalyticsShell>
      <CardContent className="flex flex-col items-center gap-3 px-4 py-12 text-center">
        <div className="flex size-7 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
          <Icon className="size-3.5" />
        </div>
        <div className="max-w-md">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </CardContent>
    </ForecastAnalyticsShell>
  );
}

function ForecastSkeleton({ embedded = false }: { embedded?: boolean }) {
  const inner = (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-4 w-2/3" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
      <Skeleton className="h-12 w-full rounded-lg" />
    </div>
  );

  if (embedded) {
    return (
      <ForecastAnalyticsShell>
        <CardContent className="px-4 py-3.5">
          <Skeleton className="h-10 w-full max-w-md" />
        </CardContent>
        <div className="border-t border-border/60 px-4 py-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-30 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="border-t border-border/60 px-4 py-4">
          <Skeleton className="h-10 w-full rounded-full" />
        </div>
      </ForecastAnalyticsShell>
    );
  }

  return (
    <Card className="gap-0 rounded-lg py-0 shadow-sm">
      <CardContent className="px-5 py-5">{inner}</CardContent>
    </Card>
  );
}

type BreakdownRow = ForecastBreakdownRow;

function ForecastBreakdownCard({
  title,
  description,
  variant,
  rows,
  embedded = false,
  showLegend = true,
}: {
  title: string;
  description: string;
  variant: "provider" | "model";
  rows: BreakdownRow[];
  embedded?: boolean;
  showLegend?: boolean;
}) {
  const panel = (
    <ForecastBreakdownPanel
      title={title}
      description={description}
      variant={variant}
      rows={rows}
      embedded={embedded}
      showLegend={showLegend}
    />
  );

  if (embedded) return panel;

  return (
    <div className="dashboard-surface overflow-hidden rounded-xl border border-border/50">
      {panel}
    </div>
  );
}

function ForecastAnalyticsContent({
  snapshot,
  tone,
  topCross,
  providers,
  models,
}: {
  snapshot: ForecastSnapshot;
  tone: SpendTone;
  topCross: [string, string] | undefined;
  providers: BreakdownRow[];
  models: BreakdownRow[];
}) {
  const projected = snapshot.projected_eom_chosen ?? 0;
  const limit = snapshot.monthly_limit_usd;
  const pct = snapshot.projected_pct_of_budget;
  const overage = snapshot.projected_overage_usd ?? 0;
  const methodLabel =
    METHOD_LABEL[snapshot.method ?? ""] ?? snapshot.method ?? "projection";
  const confidenceLabel =
    CONFIDENCE_LABEL[snapshot.confidence ?? ""] ??
    snapshot.confidence ??
    "unknown confidence";

  return (
    <ForecastAnalyticsShell>
      <CardContent className="px-4 py-3.5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-2">
            <div
              className={cn(
                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                TONE_ICON_CLASS[tone],
              )}
            >
              <TrendingUp className="size-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Projection summary
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                {methodLabel} · {confidenceLabel} — estimated from usage so far,
                not actual spend
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-0.5">
            <span className="text-[11px] font-medium text-muted-foreground">
              Projected month-end
            </span>
            <span
              className={cn(
                "text-lg font-bold tabular-nums leading-none tracking-tight",
                tone === "healthy"
                  ? "text-foreground"
                  : TONE_VALUE_CLASS[tone],
              )}
            >
              {usd(projected)}
            </span>
          </div>
        </div>
      </CardContent>

      <div className="border-t border-border/60 px-4 py-4 sm:px-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricOverviewCard
            label="Projected month-end"
            value={usd(projected)}
            icon={TrendingUp}
            iconClassName={TONE_ICON_CLASS[tone]}
            valueClassName={TONE_VALUE_CLASS[tone]}
            hint="Estimated spend by end of calendar month"
          />
          <MetricOverviewCard
            label="Monthly budget"
            value={limit != null ? usd(limit) : "—"}
            icon={CircleDollarSign}
            iconClassName="bg-muted/60 text-muted-foreground ring-1 ring-border/50"
            hint="Configured cap for comparison"
          />
          <MetricOverviewCard
            label="Projected usage"
            value={pct != null ? `${pct.toFixed(0)}%` : "—"}
            icon={Wallet}
            iconClassName={TONE_ICON_CLASS[tone]}
            valueClassName={TONE_VALUE_CLASS[tone]}
            progress={pct ?? undefined}
            progressClassName={
              pct != null ? TONE_PROGRESS_CLASS[tone] : undefined
            }
            hint="Projected percentage of budget"
          />
          <MetricOverviewCard
            label={overage > 0 ? "Projected overage" : "Projected headroom"}
            value={limit != null ? usd(Math.abs(overage)) : "—"}
            icon={TrendingUp}
            iconClassName={
              overage > 0
                ? TONE_ICON_CLASS[tone]
                : "bg-brand-subtle/50 text-brand ring-1 ring-brand-border/35"
            }
            valueClassName={overage > 0 ? TONE_VALUE_CLASS[tone] : undefined}
            hint={
              overage > 0
                ? "Estimated amount over budget at month-end"
                : "Estimated remaining budget at month-end"
            }
          />
        </div>
      </div>

      {topCross ? (
        <div className="border-t border-border/60 px-4 py-3.5 sm:px-5">
          <div
            className={cn(
              "flex items-start gap-2 rounded-lg border px-3.5 py-2.5",
              tone === "exceeded"
                ? "border-destructive/25 bg-destructive/5 dark:bg-destructive/10"
                : "border-amber-200/50 bg-amber-50/50 dark:border-amber-900/40 dark:bg-amber-950/15",
            )}
          >
            <TriangleAlert
              className={cn(
                "mt-0.5 size-3.5 shrink-0",
                tone === "exceeded"
                  ? "text-destructive"
                  : "text-amber-700 dark:text-amber-400",
              )}
            />
            <p
              className={cn(
                "text-xs leading-relaxed",
                tone === "exceeded"
                  ? "text-destructive"
                  : "text-amber-700 dark:text-amber-400",
              )}
            >
              Projected to reach{" "}
              <span className="font-semibold">{topCross[0]}%</span> of budget
              around{" "}
              <span className="font-semibold">{formatDay(topCross[1])}</span>.
            </p>
          </div>
        </div>
      ) : null}

      {providers.length > 0 || models.length > 0 ? (
        <div className="border-t border-border/60">
          <div className="flex justify-end border-b border-border/50 bg-muted/10 px-4 py-2 sm:px-5">
            <ForecastBreakdownLegend />
          </div>
          <div
            className={cn(
              "grid gap-0",
              providers.length > 0 && models.length > 0
                ? "lg:grid-cols-2 lg:divide-x lg:divide-border/60"
                : "grid-cols-1",
            )}
          >
            {providers.length > 0 ? (
              <ForecastBreakdownCard
                embedded
                showLegend={false}
                title="By provider"
                description="Month-end projection by LLM provider"
                variant="provider"
                rows={providers}
              />
            ) : null}
            {models.length > 0 ? (
              <ForecastBreakdownCard
                embedded
                showLegend={false}
                title="By model"
                description="Month-end projection by model"
                variant="model"
                rows={models}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </ForecastAnalyticsShell>
  );
}

function ForecastGovernanceContent({
  snapshot,
  tone,
  statStatus,
  topCross,
  providers,
  models,
}: {
  snapshot: ForecastSnapshot;
  tone: SpendTone;
  statStatus: "ok" | "warning" | "critical";
  topCross: [string, string] | undefined;
  providers: BreakdownRow[];
  models: BreakdownRow[];
}) {
  const projected = snapshot.projected_eom_chosen ?? 0;
  const limit = snapshot.monthly_limit_usd;
  const pct = snapshot.projected_pct_of_budget;
  const overage = snapshot.projected_overage_usd ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs text-muted-foreground">
        {METHOD_LABEL[snapshot.method ?? ""] ?? snapshot.method},{" "}
        {CONFIDENCE_LABEL[snapshot.confidence ?? ""] ?? snapshot.confidence} — a
        projection from usage so far, not actual spend.
      </p>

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
          accent="default"
          label="Monthly budget"
          value={limit != null ? usd(limit) : "—"}
          icon={CircleDollarSign}
          hint="Configured cap for comparison"
        />
        <StatCard
          size="compact"
          accent="default"
          label="Projected usage"
          value={pct != null ? `${pct.toFixed(0)}%` : "—"}
          icon={Wallet}
          hint="Projected percentage of budget"
          status={statStatus}
        />
        <StatCard
          size="compact"
          accent={overage > 0 ? "amber" : "default"}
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

      {limit != null && pct != null ? (
        <BudgetUsageBar label="Projected budget usage" pct={pct} tone={tone} />
      ) : null}

      {topCross ? (
        <p
          className={cn(
            "rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed",
            tone === "exceeded"
              ? "border-destructive/25 bg-destructive/5 text-destructive dark:bg-destructive/10"
              : "border-amber-200/50 bg-amber-50/50 text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/15 dark:text-amber-400",
          )}
        >
          Projected to reach{" "}
          <span className="font-semibold">{topCross[0]}%</span> of budget around{" "}
          <span className="font-semibold">{formatDay(topCross[1])}</span>.
        </p>
      ) : null}

      {providers.length > 0 || models.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {providers.length > 0 ? (
            <ForecastBreakdownCard
              title="By provider"
              description="Month-end projection by LLM provider"
              variant="provider"
              rows={providers}
            />
          ) : null}
          {models.length > 0 ? (
            <ForecastBreakdownCard
              title="By model"
              description="Month-end projection by model"
              variant="model"
              rows={models}
            />
          ) : null}
        </div>
      ) : null}
    </div>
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
    if (embedded) {
      return (
        <ForecastAnalyticsEmptyState
          icon={TrendingUp}
          title="Couldn't load the forecast"
          description="Something went wrong fetching projections. Refresh the page or try again shortly."
        />
      );
    }

    return (
      <PanelEmptyState
        icon={TrendingUp}
        title="Couldn't load the forecast"
        description="Something went wrong fetching projections. Refresh the page or try again shortly."
      />
    );
  }

  if (status === "empty" || !snapshot) {
    const description = enabled
      ? "Forecasts are generated once a day, after your organization has recorded usage in the current month. Check back after the next daily run."
      : "Enable budget enforcement and record usage this month — daily projections appear after the first forecast run.";

    if (embedded) {
      return (
        <ForecastAnalyticsEmptyState
          icon={TrendingUp}
          title="No forecast yet"
          description={description}
        />
      );
    }

    return (
      <PanelEmptyState
        icon={TrendingUp}
        title="No forecast yet"
        description={description}
      />
    );
  }

  const pct = snapshot.projected_pct_of_budget;
  const tone: SpendTone =
    pct == null ? "healthy" : pct >= 100 ? "exceeded" : pct >= 80 ? "near" : "healthy";
  const statStatus =
    tone === "exceeded" ? "critical" : tone === "near" ? "warning" : "ok";

  const crossEntries = Object.entries(snapshot.forecast_cross_dates).sort(
    (a, b) => Number(b[0]) - Number(a[0]),
  );
  const topCross = crossEntries[0] as [string, string] | undefined;

  const providers = snapshot.breakdown.by_provider
    .filter((p) => p.spend_to_date > 0)
    .map((p) => ({
      key: p.provider,
      name: p.provider,
      spend: p.spend_to_date,
      projected: p.projected_chosen,
    }))
    .sort((a, b) => b.projected - a.projected);

  const models = snapshot.breakdown.by_model
    .filter((m) => m.spend_to_date > 0)
    .map((m) => ({
      key: m.model,
      name: m.model,
      spend: m.spend_to_date,
      projected: m.projected_chosen,
    }))
    .sort((a, b) => b.projected - a.projected);

  const contentProps = {
    snapshot,
    tone,
    statStatus,
    topCross,
    providers,
    models,
  };

  if (embedded) {
    return <ForecastAnalyticsContent {...contentProps} />;
  }

  return (
    <OverviewFieldCard
      icon={TrendingUp}
      title="Spend forecast"
      description="Projected month-end spend from usage so far."
    >
      <ForecastGovernanceContent {...contentProps} />
    </OverviewFieldCard>
  );
}
