import Link from "next/link";
import { AlertTriangle, TriangleAlert } from "lucide-react";

import { backend } from "@/lib/backend/client";
import { cn } from "@/lib/utils";
import {
  budgetResponseSchema,
  ENFORCEMENT_POLICY_LABELS,
  type BudgetResponse,
} from "@/lib/validations/budget";

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

// Compact budget summary on the dashboard overview. Server component: fetches
// GET /budgets with the Clerk session token via the server backend client.
// Renders nothing when budgets are disabled or unreadable, so it never disrupts
// the dashboard for orgs that don't use budgets.
export async function BudgetWidget() {
  let data: BudgetResponse;
  try {
    const res = (await backend.get("/budgets")) as { data?: unknown };
    const parsed = budgetResponseSchema.safeParse(res?.data);
    if (!parsed.success) return null;
    data = parsed.data;
  } catch {
    return null;
  }

  if (!data.settings.enabled) return null;

  const { status } = data;
  const pct = status.usagePercent ?? 0;
  const tone = status.overBudget ? "exceeded" : pct >= 80 ? "near" : "healthy";

  return (
    <Link
      href="/dashboard/cost-governance"
      className="block rounded-lg border border-border bg-card p-5 transition-colors hover:border-foreground/20"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Monthly budget
          </p>
          <p className="mt-1 text-lg font-semibold text-foreground">
            {usd(status.spendUsd)}
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              / {status.limitUsd != null ? usd(status.limitUsd) : "—"}
            </span>
          </p>
        </div>
        {tone !== "healthy" && (
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
              tone === "exceeded"
                ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                : "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
            )}
          >
            {tone === "exceeded" ? (
              <AlertTriangle className="size-3.5" />
            ) : (
              <TriangleAlert className="size-3.5" />
            )}
            {tone === "exceeded" ? "Exceeded" : "Near limit"}
          </span>
        )}
      </div>

      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full",
            tone === "exceeded"
              ? "bg-red-500"
              : tone === "near"
              ? "bg-amber-500"
              : "bg-emerald-500",
          )}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {status.remainingUsd != null
            ? `${usd(status.remainingUsd)} remaining`
            : ""}
        </span>
        <span>{ENFORCEMENT_POLICY_LABELS[status.policy]}</span>
      </div>
    </Link>
  );
}
