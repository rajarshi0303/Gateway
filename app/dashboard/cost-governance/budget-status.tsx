import { AlertTriangle, CheckCircle2, TriangleAlert, Activity } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ENFORCEMENT_POLICY_LABELS,
  type BudgetAction,
  type BudgetStatus,
} from "@/lib/validations/budget";

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function requestStateLabel(status: BudgetStatus): string {
  if (!status.overBudget) return "Allowed";
  switch (status.policy) {
    case "hard_stop":      return "Blocked (403 budget_exceeded)";
    case "fallback_model": return "Routed to fallback model";
    case "notify_only":
    default:               return "Allowed";
  }
}

export function BudgetStatusPanel({
  status,
  recentActions,
}: {
  status: BudgetStatus;
  recentActions: BudgetAction[];
}) {
  const pct = status.usagePercent ?? 0;
  const tone = status.overBudget ? "exceeded" : pct >= 80 ? "near" : "healthy";
  const exceededBy =
    status.limitUsd != null ? Math.max(status.spendUsd - status.limitUsd, 0) : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Status banner */}
      <div className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3.5",
        tone === "exceeded" && "border-red-300/60 bg-red-50/60 dark:border-red-900/40 dark:bg-red-950/20",
        tone === "near"     && "border-amber-300/60 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20",
        tone === "healthy"  && "border-emerald-300/60 bg-emerald-50/60 dark:border-emerald-900/40 dark:bg-emerald-950/20",
      )}>
        {tone === "exceeded" ? (
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-600 dark:text-red-400" />
        ) : tone === "near" ? (
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
        ) : (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
        )}
        <div>
          <p className={cn(
            "text-sm font-semibold",
            tone === "exceeded" ? "text-red-700 dark:text-red-300" :
            tone === "near"     ? "text-amber-700 dark:text-amber-300" :
            "text-emerald-700 dark:text-emerald-300",
          )}>
            {tone === "exceeded" ? "Budget exceeded" : tone === "near" ? "Near budget limit" : "Healthy"}
          </p>
          <p className={cn(
            "mt-0.5 text-xs",
            tone === "exceeded" ? "text-red-600/80 dark:text-red-400/80" :
            tone === "near"     ? "text-amber-600/80 dark:text-amber-400/80" :
            "text-emerald-600/80 dark:text-emerald-400/80",
          )}>
            {tone === "exceeded"
              ? `Over by ${usd(exceededBy)}. Enforcement: ${ENFORCEMENT_POLICY_LABELS[status.policy]}. Requests: ${requestStateLabel(status)}.`
              : tone === "near"
              ? `${pct}% of the monthly budget used — approaching the limit.`
              : `${pct}% of the monthly budget used this period.`}
          </p>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Monthly budget"  value={status.limitUsd != null ? usd(status.limitUsd) : "—"} />
        <Metric label="Current spend"   value={usd(status.spendUsd)}  tone={tone === "healthy" ? undefined : tone} />
        <Metric label="Remaining"       value={status.remainingUsd != null ? usd(status.remainingUsd) : "—"} />
        <Metric label="Usage"           value={status.usagePercent != null ? `${status.usagePercent}%` : "—"} tone={tone === "healthy" ? undefined : tone} />
      </div>

      {/* Progress bar */}
      {status.limitUsd != null && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Monthly spend progress</span>
            <span className={cn(
              "text-xs font-semibold tabular-nums",
              tone === "exceeded" ? "text-red-600 dark:text-red-400" :
              tone === "near"     ? "text-amber-600 dark:text-amber-400" :
              "text-emerald-600 dark:text-emerald-400",
            )}>{pct}% of budget</span>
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
          <p className="text-xs text-muted-foreground">
            Enforcement policy:{" "}
            <span className="font-medium text-foreground">
              {ENFORCEMENT_POLICY_LABELS[status.policy]}
            </span>
          </p>
        </div>
      )}

      {/* Recent alerts & actions */}
      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-muted-foreground" />
              <span className="text-sm font-semibold text-foreground">Recent alerts &amp; actions</span>
            </div>
            {recentActions.length > 0 && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                {recentActions.length} {recentActions.length === 1 ? "event" : "events"}
              </span>
            )}
          </div>
          <div className="px-4 py-2">
            {recentActions.length > 0 ? (
              <ul className="flex flex-col divide-y divide-border">
                {recentActions.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="text-sm capitalize text-foreground">
                      {a.action.replace(/_/g, " ")}
                      {a.threshold != null ? ` — ${a.threshold}%` : ""}
                    </span>
                    <span className="truncate text-right text-xs text-muted-foreground">
                      {a.detail ?? ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-5 text-center text-sm text-muted-foreground">No budget actions yet.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "exceeded" | "near";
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
