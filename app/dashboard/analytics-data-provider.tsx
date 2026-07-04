"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import {
  AnalyticsFilterToolbar,
  type AnalyticsFilters,
  type AnalyticsRangeKey,
} from "@/components/dashboard/analytics-filter-toolbar";

import {
  type AnalyticsResponse,
  type Bucket,
} from "./analytics-charts";

const BUCKET_BY_RANGE: Record<AnalyticsRangeKey, Bucket> = {
  "24h": "hour",
  "7d": "day",
  "30d": "day",
  "90d": "day",
};

async function fetchAnalytics(
  range: AnalyticsRangeKey,
  filters: AnalyticsFilters,
): Promise<AnalyticsResponse> {
  const params = new URLSearchParams({ range });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const res = await fetch(`/api/analytics?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(body?.error ?? "Failed to load analytics.");
  }
  return (await res.json()) as AnalyticsResponse;
}

type AnalyticsDataContextValue = {
  data: AnalyticsResponse | undefined;
  bucket: Bucket;
  range: AnalyticsRangeKey;
  filters: AnalyticsFilters;
  isPending: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
};

const AnalyticsDataContext = createContext<AnalyticsDataContextValue | null>(
  null,
);

export function useAnalyticsData() {
  const context = useContext(AnalyticsDataContext);
  if (!context) {
    throw new Error(
      "useAnalyticsData must be used within AnalyticsDataProvider.",
    );
  }
  return context;
}

export function AnalyticsDataProvider({ children }: { children: ReactNode }) {
  const [range, setRange] = useState<AnalyticsRangeKey>("7d");
  const [filters, setFilters] = useState<AnalyticsFilters>({});
  const bucket = BUCKET_BY_RANGE[range];

  const { data, isPending, isFetching, isError, error } = useQuery({
    queryKey: ["analytics", range, filters],
    queryFn: () => fetchAnalytics(range, filters),
    placeholderData: keepPreviousData,
  });

  const value = useMemo(
    () => ({
      data,
      bucket,
      range,
      filters,
      isPending,
      isFetching,
      isError,
      error: error instanceof Error ? error : null,
    }),
    [data, bucket, range, filters, isPending, isFetching, isError, error],
  );

  return (
    <AnalyticsDataContext.Provider value={value}>
      <div className="flex h-full min-h-0 flex-col">
        <AnalyticsFilterToolbar
          facets={data?.facets}
          filters={filters}
          onFiltersChange={setFilters}
          range={range}
          onRangeChange={setRange}
          isFetching={isFetching}
          isPending={isPending}
        />
        {children}
      </div>
    </AnalyticsDataContext.Provider>
  );
}
