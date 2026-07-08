"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
    <Tabs defaultValue="alerts" className="gap-4">
      <TabsList className="h-9 w-full justify-start gap-0 rounded-lg bg-muted/50 p-0.5 sm:w-fit">
        <TabsTrigger
          value="alerts"
          className="h-7 flex-none rounded-md px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          Recent alerts & actions
        </TabsTrigger>
        <TabsTrigger
          value="billing"
          className="h-7 flex-none rounded-md px-3 text-xs data-[state=active]:bg-background data-[state=active]:shadow-sm"
        >
          Billing history
        </TabsTrigger>
      </TabsList>

      <TabsContent value="alerts" className="mt-0">
        {enabled ? (
          <BudgetRecentActions recentActions={recentActions} embedded />
        ) : (
          <div className="dashboard-surface rounded-xl border border-border/50 px-4 py-10 text-center text-sm text-muted-foreground">
            Enable budget enforcement in Configuration to see threshold alerts
            and enforcement events for the current period.
          </div>
        )}
      </TabsContent>

      <TabsContent value="billing" className="mt-0">
        <BillingHistory embedded />
      </TabsContent>
    </Tabs>
  );
}
