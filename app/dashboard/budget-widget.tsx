import Link from "next/link";
import { AlertTriangle, TriangleAlert } from "lucide-react";
import { ChevronRight } from "lucide-react";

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
      className="group relative block overflow-hidden rounded-xl border border-[#CDB99F] bg-[#FEFDFB] p-5 transition-all duration-300 hover:border-[#92400E]/40 hover:shadow-md hover:shadow-[#92400E]/8 dark:border-border dark:bg-card dark:hover:border-primary/30 dark:hover:shadow-primary/5"
    >
      {/* Warm gradient wash */}
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-[#EDD9C8]/40 via-transparent to-transparent dark:from-primary/[0.07]" />
      {/* Top shimmer line */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-[#92400E]/40 to-transparent dark:via-primary/50" />

      <div className="relative flex items-start justify-between gap-6">
        {/* Left: label + spend/limit */}
        <div className="flex flex-col gap-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#999999] dark:text-muted-foreground/70">
            Monthly Budget
          </p>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-[1.75rem] font-bold leading-none tabular-nums tracking-tight text-foreground">
              {usd(status.spendUsd)}
            </span>
            <span className="text-sm font-normal text-muted-foreground">
              / {status.limitUsd != null ? usd(status.limitUsd) : "—"}
            </span>
          </div>
          {status.remainingUsd != null && (
            <p className="mt-1.5 text-[11px] text-muted-foreground/70">
              {status.remainingUsd > 0
                ? `${usd(status.remainingUsd)} remaining`
                : "Limit reached"}
            </p>
          )}
        </div>

        {/* Right: percentage + status badge */}
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span
            className={cn(
              "text-3xl font-bold leading-none tabular-nums tracking-tight",
              tone === "exceeded"
                ? "text-red-600 dark:text-red-400"
                : tone === "near"
                  ? "text-amber-600 dark:text-amber-400"
                  : "text-emerald-600 dark:text-emerald-400",
            )}
          >
            {Math.round(pct)}%
          </span>
          {tone !== "healthy" && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                tone === "exceeded"
                  ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
              )}
            >
              {tone === "exceeded" ? (
                <AlertTriangle className="size-3" />
              ) : (
                <TriangleAlert className="size-3" />
              )}
              {tone === "exceeded" ? "Exceeded" : "Near limit"}
            </span>
          )}
        </div>
      </div>

      {/* Gradient progress bar */}
      <div className="relative mt-4 h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            tone === "exceeded"
              ? "bg-linear-to-r from-[#92400E] via-[#DC3545] to-[#C62F3E]"
              : tone === "near"
                ? "bg-linear-to-r from-[#1DBF73] via-[#92400E] to-[#B45309]"
                : "bg-linear-to-r from-[#1DBF73] to-[#17A060]",
          )}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>

      {/* Footer */}
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-muted-foreground/60">
          {ENFORCEMENT_POLICY_LABELS[status.policy]}
        </span>
        <span className="flex items-center gap-0.5 text-xs text-muted-foreground/50 transition-transform duration-200 group-hover:translate-x-0.5">
          View details
          <ChevronRight className="size-3" />
        </span>
      </div>
    </Link>
  );
}
