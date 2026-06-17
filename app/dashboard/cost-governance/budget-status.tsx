import { AlertTriangle, CheckCircle2, TriangleAlert } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  ENFORCEMENT_POLICY_LABELS,
  type BudgetAction,
  type BudgetStatus,
} from "@/lib/validations/budget";

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

// Whether requests are allowed / blocked / rerouted under the active policy when
// over budget — surfaced so admins know the live consequence.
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

export function BudgetStatusPanel({
  status,
  recentActions,
}: {
  status: BudgetStatus;
  recentActions: BudgetAction[];
}) {
  const pct = status.usagePercent ?? 0;
  const tone = status.overBudget
    ? "exceeded"
    : pct >= 80
    ? "near"
    : "healthy";
  const exceededBy =
    status.limitUsd != null ? Math.max(status.spendUsd - status.limitUsd, 0) : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Status banner */}
      <div
        className={cn(
          "flex items-start gap-3 rounded-lg border px-4 py-3 text-sm",
          tone === "exceeded" &&
            "border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
          tone === "near" &&
            "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
          tone === "healthy" &&
            "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
        )}
      >
        {tone === "exceeded" ? (
          <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        ) : tone === "near" ? (
          <TriangleAlert className="mt-0.5 size-5 shrink-0" />
        ) : (
          <CheckCircle2 className="mt-0.5 size-5 shrink-0" />
        )}
        <div>
          <p className="font-semibold">
            {tone === "exceeded"
              ? "Budget exceeded"
              : tone === "near"
              ? "Near budget limit"
              : "Healthy"}
          </p>
          <p className="mt-0.5">
            {tone === "exceeded"
              ? `Over by ${usd(exceededBy)}. Enforcement: ${ENFORCEMENT_POLICY_LABELS[status.policy]}. Requests: ${requestStateLabel(status)}.`
              : tone === "near"
              ? `${pct}% of the monthly budget used.`
              : `${pct}% of the monthly budget used this period.`}
          </p>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Metric label="Monthly budget" value={status.limitUsd != null ? usd(status.limitUsd) : "—"} />
        <Metric label="Current spend" value={usd(status.spendUsd)} />
        <Metric
          label="Remaining"
          value={status.remainingUsd != null ? usd(status.remainingUsd) : "—"}
        />
        <Metric
          label="Usage"
          value={status.usagePercent != null ? `${status.usagePercent}%` : "—"}
        />
      </div>

      {/* Progress bar */}
      {status.limitUsd != null && (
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

      <p className="text-sm text-muted-foreground">
        Enforcement policy:{" "}
        <span className="font-medium text-foreground">
          {ENFORCEMENT_POLICY_LABELS[status.policy]}
        </span>
      </p>

      {/* Recent alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent alerts &amp; actions</CardTitle>
        </CardHeader>
        <CardContent>
          {recentActions.length > 0 ? (
            <ul className="flex flex-col divide-y divide-border">
              {recentActions.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-4 py-2 text-sm">
                  <span className="capitalize text-foreground">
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
            <p className="text-sm text-muted-foreground">No budget actions yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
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
