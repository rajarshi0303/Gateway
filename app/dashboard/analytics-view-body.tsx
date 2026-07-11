"use client";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";

import { useAnalyticsData } from "./analytics-data-provider";
import { AnalyticsLoadingSkeleton } from "./analytics-loading-skeleton";
import type { AnalyticsResponse, Bucket } from "./analytics-charts";

type AnalyticsViewBodyProps = {
  kpiCount?: number;
  topSlot?: React.ReactNode;
  children: (data: AnalyticsResponse, bucket: Bucket) => React.ReactNode;
};

export function AnalyticsViewBody({
  kpiCount = 4,
  topSlot,
  children,
}: AnalyticsViewBodyProps) {
  const { data, bucket, isPending, isFetching, isError, error } =
    useAnalyticsData();

  return (
    <DashboardPage>
      <DashboardPageBody>
        <DashboardPageFrame width="full" gap="md">
          {topSlot}

          {isError ? (
            <DashboardAlert>
              {error?.message ?? "Failed to load analytics."}
            </DashboardAlert>
          ) : isPending ? (
            <AnalyticsLoadingSkeleton kpiCount={kpiCount} />
          ) : data ? (
            <div
              className={
                "flex flex-col gap-10 transition-opacity duration-200" +
                (isFetching ? " opacity-60" : "")
              }
            >
              {children(data, bucket)}
            </div>
          ) : null}
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
