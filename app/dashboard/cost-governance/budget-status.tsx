import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CircleDollarSign,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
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
  recentActions,
}: {
  status: BudgetStatus;
  recentActions: BudgetAction[];
}) {
  const pct = status.usagePercent ?? 0;
  const tone = getSpendTone(status);
  const exceededBy =
    status.limitUsd != null ? Math.max(status.spendUsd - status.limitUsd, 0) : 0;
  const statStatus =
    tone === "exceeded" ? "critical" : tone === "near" ? "warning" : "ok";

  return (
    <div className="flex flex-col gap-4">
      {/* Premium hero spend card */}
      <div className="group relative overflow-hidden rounded-xl border border-[#E0D4C4] bg-[#FEFDFB] p-5 transition-all duration-300 dark:border-border dark:bg-card">
        <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-[#F4E4D0]/40 via-transparent to-transparent dark:from-primary/[0.07]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-[#D4883B]/40 to-transparent dark:via-primary/50" />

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
                    ? "bg-linear-to-r from-[#D4883B] via-[#DC3545] to-[#C62F3E]"
                    : tone === "near"
                      ? "bg-linear-to-r from-[#1DBF73] via-[#D4883B] to-[#C4883B]"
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
      </div>

      {/* Metric stat cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          size="compact"
          accent="amber"
          label="Monthly budget"
          value={status.limitUsd != null ? usd(status.limitUsd) : "—"}
          icon={CircleDollarSign}
          hint="Calendar month cap in USD"
        />
        <StatCard
          size="compact"
          accent="emerald"
          label="Current spend"
          value={usd(status.spendUsd)}
          icon={Wallet}
          hint="Spend tracked for this billing period"
          status={statStatus}
        />
        <StatCard
          size="compact"
          accent="sky"
          label="Remaining"
          value={status.remainingUsd != null ? usd(status.remainingUsd) : "—"}
          icon={Activity}
          hint="Headroom before the monthly cap"
        />
        <StatCard
          size="compact"
          accent="violet"
          label="Usage"
          value={status.usagePercent != null ? `${status.usagePercent}%` : "—"}
          icon={TriangleAlert}
          hint="Percentage of budget consumed"
          status={statStatus}
        />
      </div>

      {/* Recent alerts & actions */}
      <Card className="overflow-hidden border-border/60 bg-[#FEFDFB] shadow-sm dark:bg-card">
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-4 py-3">
            <div className="flex items-center gap-2">
              <Activity className="size-4 text-muted-foreground" />
              <span className="text-sm font-semibold text-foreground">
                Recent alerts &amp; actions
              </span>
            </div>
            {recentActions.length > 0 && (
              <span className="rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                {recentActions.length}{" "}
                {recentActions.length === 1 ? "event" : "events"}
              </span>
            )}
          </div>
          <div className="px-4 py-2">
            {recentActions.length > 0 ? (
              <ul className="flex flex-col divide-y divide-border/60">
                {recentActions.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-4 py-3 transition-colors hover:bg-muted/20"
                  >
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
              <p className="py-8 text-center text-sm text-muted-foreground">
                No budget actions yet — alerts and enforcement events appear here.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
