"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { BudgetStatus } from "@/lib/validations/budget";
import { AnalyticsSection } from "./analytics-section";
import { BudgetStatusPanel } from "./cost-governance/budget-status";

export function CostBudgetForecastSection({
  status,
  enabled,
}: {
  status: BudgetStatus;
  enabled: boolean;
}) {
  return (
    <AnalyticsSection
      id="budget"
      title="Budget"
      description="Live spend and enforcement status for this billing period."
    >
      {enabled ? (
        <BudgetStatusPanel status={status} embedded />
      ) : (
        <Card className="gap-0 rounded-lg border-dashed border-border/60 bg-muted/20 py-0 shadow-none">
          <CardContent className="flex flex-col items-center gap-4 px-5 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
            <div className="max-w-md">
              <p className="text-sm font-medium text-foreground">
                Budget tracking is off
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Enable budget enforcement in Cost Governance to track live spend
                and view usage percentages.
              </p>
            </div>
            <Button variant="outline" size="sm" className="shrink-0 gap-1.5" asChild>
              <Link href="/dashboard/cost-governance">
                <Settings2 className="size-3.5" />
                Configure budgets
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </AnalyticsSection>
  );
}
