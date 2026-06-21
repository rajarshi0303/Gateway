"use client";

import { Separator } from "@/components/ui/separator";
import type { BudgetAction } from "@/lib/validations/budget";
import { BudgetRecentActions } from "./budget-status";
import { BillingHistory } from "./billing-history";

function SubsectionHeader({ title }: { title: string }) {
  return (
    <h3 className="mb-4 text-sm font-semibold text-foreground">{title}</h3>
  );
}

export function AlertsBillingPanel({
  recentActions,
  enabled,
}: {
  recentActions: BudgetAction[];
  enabled: boolean;
}) {
  return (
    <div className="flex flex-col">
      <section>
        <SubsectionHeader title="Recent alerts & actions" />
        {enabled ? (
          <BudgetRecentActions recentActions={recentActions} embedded />
        ) : (
          <div className="rounded-lg border border-border/60 bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            Enable budget enforcement in Configuration to see threshold alerts
            and enforcement events for the current period.
          </div>
        )}
      </section>

      <Separator className="my-6" />

      <section>
        <SubsectionHeader title="Billing history" />
        <BillingHistory embedded />
      </section>
    </div>
  );
}
