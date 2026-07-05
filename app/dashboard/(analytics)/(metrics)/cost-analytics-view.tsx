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
        budgetSlot || anomalySlot ? (
          <div
            className={
              budgetSlot && anomalySlot
                ? "grid gap-4 sm:grid-cols-2"
                : "grid grid-cols-1 gap-4"
            }
          >
            {budgetSlot ? <div className="min-w-0">{budgetSlot}</div> : null}
            {anomalySlot ? <div className="min-w-0">{anomalySlot}</div> : null}
          </div>
        ) : null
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
