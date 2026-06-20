"use client";

import { useEffect, useState } from "react";
import { Receipt } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  budgetPeriodsResponseSchema,
  type BudgetPeriod,
} from "@/lib/validations/budget";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const BILLING_HISTORY_LIMIT = 10;

function formatPeriod(periodStart: string): string {
  const [year, month] = periodStart.split("-");
  const idx = Number(month) - 1;
  const name = idx >= 0 && idx < 12 ? MONTHS[idx] : month;
  return `${name} ${year}`;
}

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function BillingSkeleton() {
  return (
    <Card className="overflow-hidden border-border/60 bg-[#FEFDFB] dark:bg-card">
      <CardContent className="p-0">
        <div className="border-b border-border/60 bg-muted/20 px-4 py-3">
          <div className="h-4 w-32 animate-pulse rounded bg-muted" />
        </div>
        <div className="space-y-3 px-4 py-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 animate-pulse rounded bg-muted/40" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function BillingHistory() {
  const [periods, setPeriods] = useState<BudgetPeriod[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/budgets/periods", { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setPeriods([]);
          return;
        }
        const parsed = budgetPeriodsResponseSchema.safeParse(await res.json());
        if (!cancelled && parsed.success) setPeriods(parsed.data.data);
        else if (!cancelled) setPeriods([]);
      } catch {
        if (!cancelled) setPeriods([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (periods === null) return <BillingSkeleton />;

  const visible = periods.slice(0, BILLING_HISTORY_LIMIT);

  return (
    <Card className="overflow-hidden border-border/60 bg-[#FEFDFB] shadow-sm dark:bg-card">
      <CardContent className="p-0">
        <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <Receipt className="size-4 text-muted-foreground" />
            <span className="text-sm font-semibold text-foreground">Billing history</span>
          </div>
          {visible.length > 0 && (
            <span className="rounded-full border border-border/60 bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              {visible.length}
              {periods.length > BILLING_HISTORY_LIMIT
                ? ` of ${periods.length}`
                : ""}{" "}
              {visible.length === 1 ? "period" : "periods"}
            </span>
          )}
        </div>

        {visible.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            No billing periods yet — historical spend appears here after your first
            tracked month.
          </p>
        ) : (
          <div className="overflow-x-auto px-4 py-2">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="pb-2 text-left font-semibold">Month</th>
                  <th className="pb-2 text-right font-semibold">Spend</th>
                  <th className="pb-2 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr
                    key={p.period_start}
                    className="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/20"
                  >
                    <td className="py-2.5 text-sm text-foreground">
                      {formatPeriod(p.period_start)}
                    </td>
                    <td className="py-2.5 text-right font-mono text-sm tabular-nums text-foreground">
                      {usd(p.spend_usd)}
                    </td>
                    <td className="py-2.5 text-right">
                      <span
                        className={cn(
                          "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                          p.over_budget
                            ? "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
                        )}
                      >
                        {p.over_budget ? "Over budget" : "Within budget"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
