"use client";

import { AnalyticsViewBody } from "../../analytics-view-body";
import { RequestAnalyticsContent } from "../../request-analytics-content";

export function RequestAnalyticsView() {
  return (
    <AnalyticsViewBody kpiCount={4}>
      {(data, bucket) => (
        <RequestAnalyticsContent data={data} bucket={bucket} />
      )}
    </AnalyticsViewBody>
  );
}
