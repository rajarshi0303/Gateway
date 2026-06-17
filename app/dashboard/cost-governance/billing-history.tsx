"use client";

import { useEffect, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  budgetPeriodsResponseSchema,
  type BudgetPeriod,
} from "@/lib/validations/budget";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// Format a "YYYY-MM-01" period_start as "Mon YYYY" without constructing a Date
// (avoids any timezone shift on the day boundary).
function formatPeriod(periodStart: string): string {
  const [year, month] = periodStart.split("-");
  const idx = Number(month) - 1;
  const name = idx >= 0 && idx < 12 ? MONTHS[idx] : month;
  return `${name} ${year}`;
}

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

// Billing history — recorded spend per past/current month. Fetches the Next API
// route GET /api/budgets/periods (direct Supabase read, mirroring request-logs).
// The over-budget flag reflects the limit in force that month (the period table
// doesn't store the historical limit), so no spend % is shown to avoid projecting
// today's limit onto past periods. Self-hides until at least one period exists.
export function BillingHistory() {
  const [periods, setPeriods] = useState<BudgetPeriod[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/budgets/periods", { cache: "no-store" });
        if (!res.ok) return;
        const parsed = budgetPeriodsResponseSchema.safeParse(await res.json());
        if (!cancelled && parsed.success) setPeriods(parsed.data.data);
      } catch {
        // Best-effort secondary panel — leave it hidden on any failure.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (periods.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Billing history</CardTitle>
      </CardHeader>
      <CardContent>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
              <th className="pb-2 font-medium">Month</th>
              <th className="pb-2 text-right font-medium">Spend</th>
              <th className="pb-2 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => (
              <tr key={p.period_start} className="border-b border-border/60 last:border-0">
                <td className="py-2 text-foreground">{formatPeriod(p.period_start)}</td>
                <td className="py-2 text-right tabular-nums text-foreground">
                  {usd(p.spend_usd)}
                </td>
                <td className="py-2 text-right">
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
      </CardContent>
    </Card>
  );
}
