import Link from "next/link";
import {
  AlertTriangle,
  ChevronRight,
  TriangleAlert,
  Wallet,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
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

const TONE_STYLES = {
  healthy: {
    icon: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    pct: "text-emerald-600 dark:text-emerald-500",
    bar: "bg-emerald-500",
  },
  near: {
    icon: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    pct: "text-amber-600 dark:text-amber-500",
    bar: "bg-amber-500",
  },
  exceeded: {
    icon: "bg-red-500/10 text-red-600 dark:text-red-400",
    pct: "text-red-600 dark:text-red-400",
    bar: "bg-red-500",
  },
} as const;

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
  const styles = TONE_STYLES[tone];

  const remainingHint =
    status.remainingUsd != null
      ? status.remainingUsd > 0
        ? `${usd(status.remainingUsd)} remaining`
        : "Limit reached"
      : null;

  const hint = [remainingHint, ENFORCEMENT_POLICY_LABELS[status.policy]]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href="/dashboard/cost-governance"
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card className="h-full gap-0 border-border/60 py-0 shadow-sm transition-shadow group-hover:shadow-md">
        <CardContent className="px-4 py-3.5">
          <div className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-2">
                <div
                  className={cn(
                    "flex size-7 shrink-0 items-center justify-center rounded-md",
                    styles.icon,
                  )}
                >
                  <Wallet className="size-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-muted-foreground">
                    Monthly budget
                  </p>
                  <p className="mt-1 text-2xl font-bold leading-none tabular-nums tracking-tight text-foreground">
                    {usd(status.spendUsd)}
                    <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                      / {status.limitUsd != null ? usd(status.limitUsd) : "—"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <span
                  className={cn(
                    "text-2xl font-bold leading-none tabular-nums tracking-tight",
                    styles.pct,
                  )}
                >
                  {Math.round(pct)}%
                </span>
                {tone !== "healthy" ? (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                      tone === "exceeded"
                        ? "bg-red-500/10 text-red-600 dark:text-red-400"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                    )}
                  >
                    {tone === "exceeded" ? (
                      <AlertTriangle className="size-3" />
                    ) : (
                      <TriangleAlert className="size-3" />
                    )}
                    {tone === "exceeded" ? "Exceeded" : "Near limit"}
                  </span>
                ) : null}
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C2340]/90 dark:bg-muted">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  styles.bar,
                )}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-[11px] leading-snug text-muted-foreground line-clamp-1">
                {hint}
              </p>
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-colors group-hover:text-foreground">
                View details
                <ChevronRight className="size-3" />
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
