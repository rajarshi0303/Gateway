"use client";

import type { BudgetStatus } from "@/lib/validations/budget";
import { BudgetStatusPanel } from "./budget-status";
import { ForecastPanel } from "./forecast-panel";

export function BudgetOverviewPanel({
  status,
  enabled,
}: {
  status: BudgetStatus;
  enabled: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      <BudgetStatusPanel status={status} embedded />

      <section className="flex flex-col gap-4 border-t border-border/50 pt-6">
        <h3 className="text-sm font-semibold text-foreground">Spend forecast</h3>
        <ForecastPanel enabled={enabled} embedded />
      </section>
    </div>
  );
}
