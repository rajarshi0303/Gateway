import Link from "next/link";
import { ChevronRight, TriangleAlert } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { backend } from "@/lib/backend/client";
import { cn } from "@/lib/utils";
import {
  budgetResponseSchema,
  type BudgetResponse,
  type CostAnomaly,
} from "@/lib/validations/budget";

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

const dateFmt = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

function formatDay(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : dateFmt.format(d);
}

/**
 * Compact alert surfaced on the main dashboard when a recent daily spend-spike was
 * detected. Server component: fetches GET /budgets (same source as the Cost
 * Governance page) and renders the most recent anomaly. Returns null when there's
 * nothing to show, so the dashboard stays clean — mirrors BudgetWidget.
 */
export async function AnomalyWidget() {
  let data: BudgetResponse;
  try {
    const res = (await backend.get("/budgets")) as { data?: unknown };
    const parsed = budgetResponseSchema.safeParse(res?.data);
    if (!parsed.success) return null;
    data = parsed.data;
  } catch {
    return null;
  }

  const anomalies = data.recentAnomalies;
  if (anomalies.length === 0) return null;

  const latest: CostAnomaly = anomalies[0];
  const ratio = latest.ratio;
  // A severe spike (≥10×) reads red; a milder one amber.
  const severe = ratio != null && ratio >= 10;
  const ratioLabel = ratio != null ? `${ratio.toFixed(1)}×` : "—";

  return (
    <Link
      href="/dashboard/cost-governance"
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card
        className={cn(
          "h-full gap-0 py-0 shadow-sm transition-shadow group-hover:shadow-md",
          severe
            ? "border-red-300/60 dark:border-red-900/50"
            : "border-amber-300/60 dark:border-amber-900/50",
        )}
      >
        <CardContent className="px-4 py-3.5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-md",
                  severe
                    ? "bg-red-500/10 text-red-600 dark:text-red-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                )}
              >
                <TriangleAlert className="size-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Cost anomaly detected
                  {anomalies.length > 1 ? (
                    <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                      +{anomalies.length - 1} more
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  AI spending increased{" "}
                  <span
                    className={cn(
                      "tabular-nums",
                      severe
                        ? "text-red-600 dark:text-red-400"
                        : "text-amber-600 dark:text-amber-500",
                    )}
                  >
                    {ratioLabel}
                  </span>{" "}
                  vs normal
                </p>
                <p className="mt-0.5 truncate text-[11px] leading-snug text-muted-foreground">
                  {usd(latest.spend_usd)} on {formatDay(latest.anomaly_date)} ·
                  typical ~{usd(latest.baseline_avg_usd)}/day
                </p>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-colors group-hover:text-foreground">
              Review
              <ChevronRight className="size-3" />
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
