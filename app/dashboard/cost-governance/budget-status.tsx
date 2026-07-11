import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  Ban,
  Bell,
  CheckCircle2,
  CircleDollarSign,
  TrendingUp,
  TriangleAlert,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  ENFORCEMENT_POLICY_LABELS,
  type BudgetAction,
  type BudgetStatus,
} from "@/lib/validations/budget";
import {
  BudgetUsageBar,
  type SpendTone,
} from "./cost-governance-panel-primitives";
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

function getSpendTone(status: BudgetStatus): SpendTone {
  const pct = status.usagePercent ?? 0;
  if (status.overBudget) return "exceeded";
  if (pct >= 80) return "near";
  return "healthy";
}

function StatusBanner({
  status,
  tone,
  pct,
  exceededBy,
}: {
  status: BudgetStatus;
  tone: SpendTone;
  pct: number;
  exceededBy: number;
}) {
  return (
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
  );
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
  const statStatus =
    tone === "exceeded" ? "critical" : tone === "near" ? "warning" : "ok";
  const exceededBy =
    status.limitUsd != null ? Math.max(status.spendUsd - status.limitUsd, 0) : 0;

  const body = (
    <div className="flex flex-col gap-4">
      <StatusBanner
        status={status}
        tone={tone}
        pct={pct}
        exceededBy={exceededBy}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          size="compact"
          accent="amber"
          label="Current spend"
          value={usd(status.spendUsd)}
          icon={Wallet}
          hint={
            status.limitUsd != null
              ? `of ${usd(status.limitUsd)} monthly limit`
              : "No monthly limit configured"
          }
          status={statStatus}
          delta={{
            label: `${Math.round(pct)}% used`,
            tone:
              tone === "exceeded"
                ? "bad"
                : tone === "near"
                  ? "neutral"
                  : "good",
          }}
        />
        <StatCard
          size="compact"
          accent="emerald"
          label="Monthly budget"
          value={status.limitUsd != null ? usd(status.limitUsd) : "—"}
          icon={CircleDollarSign}
          hint="Configured cap for this calendar month"
        />
        <StatCard
          size="compact"
          accent="violet"
          label={exceededBy > 0 ? "Over budget" : "Remaining"}
          value={
            status.remainingUsd != null
              ? usd(Math.abs(status.remainingUsd))
              : exceededBy > 0
                ? usd(exceededBy)
                : "—"
          }
          icon={TrendingUp}
          hint={
            exceededBy > 0
              ? "Amount above the monthly limit"
              : status.remainingUsd != null && status.remainingUsd > 0
                ? "Headroom before the limit"
                : "Limit reached"
          }
          status={exceededBy > 0 ? statStatus : "ok"}
        />
      </div>

      {status.limitUsd != null ? (
        embedded ? (
          <p className="text-xs text-muted-foreground">
            Enforcement policy:{" "}
            <span className="font-medium text-foreground">
              {ENFORCEMENT_POLICY_LABELS[status.policy]}
            </span>
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            <BudgetUsageBar label="Current budget usage" pct={pct} tone={tone} />
            <p className="text-xs text-muted-foreground">
              Enforcement policy:{" "}
              <span className="font-medium text-foreground">
                {ENFORCEMENT_POLICY_LABELS[status.policy]}
              </span>
            </p>
          </div>
        )
      ) : null}
    </div>
  );

  if (embedded) {
    return body;
  }

  return (
    <div className="dashboard-surface rounded-xl border border-border/50 p-5">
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
      embedded={embedded}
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
    <Card className="dashboard-surface overflow-hidden rounded-xl border-border/50">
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
