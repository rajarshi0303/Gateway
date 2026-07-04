"use client";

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
    <main className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
          {topSlot}

          {isError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error?.message ?? "Failed to load analytics."}
            </div>
          ) : isPending ? (
            <AnalyticsLoadingSkeleton kpiCount={kpiCount} />
          ) : data ? (
            <div
              className={
                "flex flex-col gap-10 transition-opacity" +
                (isFetching ? " opacity-70" : "")
              }
            >
              {children(data, bucket)}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
