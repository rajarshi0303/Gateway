import Link from "next/link";
import {
  Bell,
  CircleDollarSign,
  ShieldAlert,
  TriangleAlert,
  TrendingUp,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import {
  ENFORCEMENT_POLICY_LABELS,
  type BudgetSettings,
  type BudgetStatus,
  type CostAnomaly,
} from "@/lib/validations/budget";

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function headerBadge(
  settings: BudgetSettings,
  status: BudgetStatus,
): { label: string; variant?: "live" } {
  if (!settings.enabled) return { label: "Enforcement inactive" };
  const pct = status.usagePercent ?? 0;
  if (status.overBudget) {
    return { label: "Over budget", variant: "live" };
  }
  if (pct >= 80) {
    return { label: `${Math.round(pct)}% used · monitoring`, variant: "live" };
  }
  return {
    label: `${Math.round(pct)}% used · ${ENFORCEMENT_POLICY_LABELS[settings.enforcement_policy]}`,
    variant: "live",
  };
}

export function CostGovernanceOverview({
  settings,
  status,
  recentAnomalies,
}: {
  settings: BudgetSettings;
  status: BudgetStatus;
  recentAnomalies: CostAnomaly[];
}) {
  const enabled = settings.enabled;
  const pct = status.usagePercent ?? 0;
  const overBudget = enabled && status.overBudget;
  const nearLimit = enabled && !overBudget && pct >= 80;
  const budgetValue =
    settings.monthly_limit_usd != null
      ? usd(settings.monthly_limit_usd)
      : "Not set";
  const thresholds = settings.alert_thresholds;
  const anomalyCount = recentAnomalies.length;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricOverviewCard
        label="Enforcement"
        value={enabled ? "On" : "Off"}
        icon={ShieldAlert}
        iconClassName={
          !enabled
            ? "bg-muted/60 text-muted-foreground"
            : overBudget
              ? "bg-red-500/10 text-red-600 dark:text-red-400"
              : nearLimit
                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        }
        valueClassName={
          overBudget
            ? "text-red-600 dark:text-red-400"
            : nearLimit
              ? "text-amber-600 dark:text-amber-500"
              : undefined
        }
        progress={enabled ? pct : undefined}
        progressClassName={
          overBudget
            ? "bg-red-500"
            : nearLimit
              ? "bg-amber-500"
              : "bg-emerald-500"
        }
        hint={
          enabled
            ? `${ENFORCEMENT_POLICY_LABELS[settings.enforcement_policy]} · ${Math.round(pct)}% of budget used`
            : "Monthly checks and alerts are paused"
        }
      />

      <MetricOverviewCard
        label="Monthly budget"
        value={budgetValue}
        icon={CircleDollarSign}
        iconClassName={
          settings.monthly_limit_usd != null
            ? "bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40"
            : "bg-muted/60 text-muted-foreground"
        }
        hint={
          enabled && status.spendUsd != null
            ? `${usd(status.spendUsd)} spent this period · resets on the 1st`
            : "Calendar-month spend cap for the organization"
        }
      />

      <MetricOverviewCard
        label="Alert thresholds"
        value={String(thresholds.length)}
        icon={Bell}
        iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
        hint={
          thresholds.length > 0
            ? `${thresholds.join("%, ")}% of budget · once per billing period`
            : "Add at least one threshold to get notified"
        }
      />

      <MetricOverviewCard
        label="Anomaly detection"
        value={settings.anomaly_enabled ? "On" : "Off"}
        icon={TriangleAlert}
        iconClassName={
          settings.anomaly_enabled
            ? anomalyCount > 0
              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            : "bg-muted/60 text-muted-foreground"
        }
        valueClassName={
          settings.anomaly_enabled && anomalyCount > 0
            ? "text-amber-600 dark:text-amber-500"
            : undefined
        }
        hint={
          settings.anomaly_enabled
            ? anomalyCount > 0
              ? `${anomalyCount} recent spike${anomalyCount === 1 ? "" : "s"} · ${settings.anomaly_threshold_multiplier}× daily average`
              : `${settings.anomaly_threshold_multiplier}× daily average · no recent spikes`
            : "Daily sweep for unusual spend spikes is off"
        }
      />
    </div>
  );
}

export function CostGovernanceAnalyticsNote() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/15 px-4 py-3">
      <p className="text-xs leading-relaxed text-muted-foreground">
        Live spend, usage %, and month-end forecast stay on Cost Analytics —
        this page configures enforcement only.
      </p>
      <Link
        href="/dashboard/cost"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground transition-colors hover:text-brand-strong"
      >
        Open Cost Analytics
        <TrendingUp className="size-3.5" />
      </Link>
    </div>
  );
}
