import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  Ban,
  Bell,
  CheckCircle2,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ENFORCEMENT_POLICY_LABELS,
  type BudgetAction,
  type BudgetStatus,
} from "@/lib/validations/budget";
import {
  GovernanceDataRow,
  GovernanceDataTable,
  GovernancePeriodCell,
  GovernanceStatusPill,
  GovernanceTimeCell,
  GovernanceTypeIcon,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "./governance-table-primitives";

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function requestStateLabel(status: BudgetStatus): string {
  if (!status.overBudget) return "Allowed";
  switch (status.policy) {
    case "hard_stop":
      return "Blocked (403 budget_exceeded)";
    case "fallback_model":
      return "Routed to fallback model";
    case "notify_only":
    default:
      return "Allowed";
  }
}

type SpendTone = "healthy" | "near" | "exceeded";

function getSpendTone(status: BudgetStatus): SpendTone {
  const pct = status.usagePercent ?? 0;
  if (status.overBudget) return "exceeded";
  if (pct >= 80) return "near";
  return "healthy";
}

export function BudgetStatusPanel({
  status,
  embedded = false,
}: {
  status: BudgetStatus;
  embedded?: boolean;
}) {
  const pct = status.usagePercent ?? 0;
  const tone = getSpendTone(status);
  const exceededBy =
    status.limitUsd != null ? Math.max(status.spendUsd - status.limitUsd, 0) : 0;

  const body = (
    <>
      {!embedded ? (
        <>
          <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-brand-subtle/40 via-transparent to-transparent dark:from-primary/[0.07]" />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand-strong/40 to-transparent dark:via-primary/50" />
        </>
      ) : null}

      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div
              className={cn(
                "flex items-start gap-3 rounded-lg border px-3.5 py-3",
                tone === "exceeded" &&
                  "border-red-300/60 bg-red-50/60 dark:border-red-900/40 dark:bg-red-950/20",
                tone === "near" &&
                  "border-amber-300/60 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20",
                tone === "healthy" &&
                  "border-emerald-300/60 bg-emerald-50/60 dark:border-emerald-900/40 dark:bg-emerald-950/20",
              )}
            >
              {tone === "exceeded" ? (
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
              ) : tone === "near" ? (
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              )}
              <div className="min-w-0">
                <p
                  className={cn(
                    "text-sm font-semibold",
                    tone === "exceeded"
                      ? "text-red-700 dark:text-red-300"
                      : tone === "near"
                        ? "text-amber-700 dark:text-amber-300"
                        : "text-emerald-700 dark:text-emerald-300",
                  )}
                >
                  {tone === "exceeded"
                    ? "Budget exceeded"
                    : tone === "near"
                      ? "Near budget limit"
                      : "Healthy"}
                </p>
                <p
                  className={cn(
                    "mt-0.5 text-xs leading-relaxed",
                    tone === "exceeded"
                      ? "text-red-600/80 dark:text-red-400/80"
                      : tone === "near"
                        ? "text-amber-600/80 dark:text-amber-400/80"
                        : "text-emerald-600/80 dark:text-emerald-400/80",
                  )}
                >
                  {tone === "exceeded"
                    ? `Over by ${usd(exceededBy)}. Enforcement: ${ENFORCEMENT_POLICY_LABELS[status.policy]}. Requests: ${requestStateLabel(status)}.`
                    : tone === "near"
                      ? `${pct}% of the monthly budget used — approaching the limit.`
                      : `${pct}% of the monthly budget used this period.`}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-[#999999] dark:text-muted-foreground/70">
                Current spend
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[2rem] font-bold leading-none tabular-nums tracking-tight text-foreground">
                  {usd(status.spendUsd)}
                </span>
                <span className="text-sm font-normal text-muted-foreground">
                  / {status.limitUsd != null ? usd(status.limitUsd) : "—"}
                </span>
              </div>
              {status.remainingUsd != null && (
                <p className="mt-1 text-[11px] text-muted-foreground/70">
                  {status.remainingUsd > 0
                    ? `${usd(status.remainingUsd)} remaining`
                    : "Limit reached"}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-start sm:items-end">
            <span
              className={cn(
                "text-4xl font-bold leading-none tabular-nums tracking-tight",
                tone === "exceeded"
                  ? "text-red-600 dark:text-red-400"
                  : tone === "near"
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-emerald-600 dark:text-emerald-400",
              )}
            >
              {Math.round(pct)}%
            </span>
            <span className="mt-1 text-[11px] text-muted-foreground">
              of monthly budget
            </span>
          </div>
        </div>

        {status.limitUsd != null && (
          <div className="relative mt-4 flex flex-col gap-2">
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
            <p className="text-xs text-muted-foreground">
              Enforcement policy:{" "}
              <span className="font-medium text-foreground">
                {ENFORCEMENT_POLICY_LABELS[status.policy]}
              </span>
            </p>
          </div>
        )}
    </>
  );

  if (embedded) {
    return <div className="relative">{body}</div>;
  }

  return (
    <div className="group relative overflow-hidden rounded-lg border border-brand-border/50 bg-card p-5 transition-all duration-300 dark:border-border dark:bg-card">
      {body}
    </div>
  );
}

const RECENT_ACTIONS_LIMIT = 10;

type ActionMeta = {
  icon: LucideIcon;
  label: string;
  statusLabel: string;
  statusTone: "success" | "warning" | "danger" | "neutral" | "info" | "scheduled";
};

function getActionMeta(action: BudgetAction): ActionMeta {
  switch (action.action) {
    case "alert_sent": {
      const threshold = action.threshold ?? 0;
      if (threshold >= 100) {
        return {
          icon: Bell,
          label: "Threshold alert",
          statusLabel: "Limit reached",
          statusTone: "danger",
        };
      }
      if (threshold >= 90) {
        return {
          icon: Bell,
          label: "Threshold alert",
          statusLabel: "Critical",
          statusTone: "warning",
        };
      }
      return {
        icon: Bell,
        label: "Threshold alert",
        statusLabel: "Sent",
        statusTone: "success",
      };
    }
    case "forecast_alert":
      return {
        icon: TrendingUp,
        label: "Forecast alert",
        statusLabel: "Projected",
        statusTone: "warning",
      };
    case "fallback_applied":
      return {
        icon: ArrowRightLeft,
        label: "Fallback applied",
        statusLabel: "Applied",
        statusTone: "success",
      };
    case "request_blocked":
      return {
        icon: Ban,
        label: "Request blocked",
        statusLabel: "Blocked",
        statusTone: "danger",
      };
    case "anomaly_detected":
      return {
        icon: TriangleAlert,
        label: "Anomaly detected",
        statusLabel: "Spike",
        statusTone: "danger",
      };
    default:
      return {
        icon: Activity,
        label: action.action.replace(/_/g, " "),
        statusLabel: "Recorded",
        statusTone: "neutral",
      };
  }
}

export function BudgetRecentActions({
  recentActions,
  embedded = false,
}: {
  recentActions: BudgetAction[];
  embedded?: boolean;
}) {
  const visible = recentActions.slice(0, RECENT_ACTIONS_LIMIT);

  const table = (
    <GovernanceDataTable
      isEmpty={visible.length === 0}
      emptyMessage="No budget actions yet — alerts and enforcement events appear here."
      head={
        <>
          <TableHead className={governanceTableHeadClass}>Type</TableHead>
          <TableHead className={governanceTableHeadClass}>Time</TableHead>
          <TableHead className={governanceTableHeadClass}>Period</TableHead>
          <TableHead className={governanceTableHeadClass}>Action</TableHead>
          <TableHead className={governanceTableHeadClass}>Status</TableHead>
        </>
      }
    >
      {visible.map((action) => {
        const meta = getActionMeta(action);
        return (
          <GovernanceDataRow key={action.id}>
            <TableCell className={governanceTableCellClass}>
              <GovernanceTypeIcon icon={meta.icon} />
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <GovernanceTimeCell iso={action.created_at} />
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <GovernancePeriodCell periodStart={action.period_start} />
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <span className="text-sm text-foreground">
                {meta.label}
                {action.threshold != null ? ` · ${action.threshold}%` : ""}
              </span>
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <GovernanceStatusPill
                label={meta.statusLabel}
                tone={meta.statusTone}
              />
            </TableCell>
          </GovernanceDataRow>
        );
      })}
    </GovernanceDataTable>
  );

  if (embedded) {
    return table;
  }

  return (
    <Card className="overflow-hidden rounded-lg border-border/60 bg-card shadow-sm dark:bg-card">
      <CardContent className="p-0">
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/60 bg-muted/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-muted-foreground" />
            <CardTitle className="text-sm">Recent alerts &amp; actions</CardTitle>
          </div>
          {visible.length > 0 && (
            <Badge variant="outline" className="text-[10px] font-medium">
              {visible.length}
              {recentActions.length > RECENT_ACTIONS_LIMIT
                ? ` of ${recentActions.length}`
                : ""}{" "}
              {visible.length === 1 ? "event" : "events"}
            </Badge>
          )}
        </CardHeader>
        <div className="p-4">{table}</div>
      </CardContent>
    </Card>
  );
}
