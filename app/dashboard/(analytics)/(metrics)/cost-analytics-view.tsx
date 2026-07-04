"use client";

import type { BudgetStatus } from "@/lib/validations/budget";
import { AnalyticsViewBody } from "../../analytics-view-body";
import { CostAnalyticsContent } from "../../cost-analytics-content";

export function CostAnalyticsView({
  budgetSlot,
  anomalySlot,
  budgetStatus,
  budgetEnabled = false,
}: {
  budgetSlot?: React.ReactNode;
  anomalySlot?: React.ReactNode;
  budgetStatus?: BudgetStatus;
  budgetEnabled?: boolean;
}) {
  return (
    <AnalyticsViewBody
      kpiCount={3}
      topSlot={
        <>
          {budgetSlot}
          {anomalySlot}
        </>
      }
    >
      {(data, bucket) => (
        <CostAnalyticsContent
          data={data}
          bucket={bucket}
          budgetStatus={budgetStatus}
          budgetEnabled={budgetEnabled}
        />
      )}
    </AnalyticsViewBody>
  );
}
