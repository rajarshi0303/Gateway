"use client";

import { Receipt } from "lucide-react";

import type { BudgetAction } from "@/lib/validations/budget";
import { BudgetRecentActions } from "./budget-status";
import { BillingHistory } from "./billing-history";

export function AlertsBillingPanel({
  recentActions,
  enabled,
}: {
  recentActions: BudgetAction[];
  enabled: boolean;
}) {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Recent alerts &amp; actions
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Threshold alerts and enforcement events for the current period.
            </p>
          </div>
        </div>

        {enabled ? (
          <BudgetRecentActions recentActions={recentActions} embedded />
        ) : (
          <div className="rounded-xl border border-dashed border-border/60 bg-muted/10 px-4 py-10 text-center text-sm text-muted-foreground">
            Enable budget enforcement in Configuration to see threshold alerts
            and enforcement events.
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-start gap-2">
          <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
            <Receipt className="size-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-tight text-foreground">
              Billing history
            </h3>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Closed calendar months with spend and budget outcome.
            </p>
          </div>
        </div>
        <BillingHistory embedded />
      </section>
    </div>
  );
}
