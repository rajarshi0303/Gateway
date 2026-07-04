"use client";

import { AnalyticsViewBody } from "../../analytics-view-body";
import { CostAnalyticsContent } from "../../cost-analytics-content";

export function CostAnalyticsView({
  budgetSlot,
  anomalySlot,
}: {
  budgetSlot?: React.ReactNode;
  anomalySlot?: React.ReactNode;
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
        <CostAnalyticsContent data={data} bucket={bucket} />
      )}
    </AnalyticsViewBody>
  );
}
