"use client";

import { AlertTriangle, DollarSign, Receipt } from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import { formatCostUsd } from "@/lib/utils";
import { AnalyticsSection } from "./analytics-section";
import {
  type AnalyticsResponse,
  type Bucket,
  CostOverTimeChart,
  DimensionBreakdownChart,
} from "./analytics-charts";
import type { BudgetStatus } from "@/lib/validations/budget";
import { SpendInsights } from "./spend-insights";
import { CostBudgetForecastSection } from "./cost-budget-forecast-section";
import { CostSpendForecastSection } from "./cost-spend-forecast-section";

const numberFormatter = new Intl.NumberFormat();

export function CostAnalyticsContent({
  data,
  bucket,
  budgetStatus,
  budgetEnabled = false,
}: {
  data: AnalyticsResponse;
  bucket: Bucket;
  budgetStatus?: BudgetStatus;
  budgetEnabled?: boolean;
}) {
  const { summary } = data;
  const costPerRequest =
    summary.total_requests > 0
      ? summary.total_cost / summary.total_requests
      : 0;

  return (
    <>
      <AnalyticsSection
        id="overview"
        title="Overview"
        description="Spend and cost drivers for the selected range."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <MetricOverviewCard
            label="Total cost"
            value={formatCostUsd(summary.total_cost)}
            icon={DollarSign}
            iconClassName="bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40"
            hint="Upstream spend for the selected range"
          />
          <MetricOverviewCard
            label="Wasted spend"
            value={formatCostUsd(summary.failed_cost)}
            icon={AlertTriangle}
            iconClassName="bg-red-500/10 text-red-600 dark:text-red-400"
            hint={`${numberFormatter.format(summary.error_count)} failed request${summary.error_count === 1 ? "" : "s"}`}
          />
          <MetricOverviewCard
            label="Avg cost / request"
            value={formatCostUsd(costPerRequest)}
            icon={Receipt}
            iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400"
            hint={`Across ${numberFormatter.format(summary.total_requests)} request${summary.total_requests === 1 ? "" : "s"}`}
          />
        </div>
      </AnalyticsSection>

      {budgetStatus ? (
        <CostBudgetForecastSection
          status={budgetStatus}
          enabled={budgetEnabled}
        />
      ) : null}

      <AnalyticsSection
        id="cost"
        title="Cost breakdown"
        description="Where your spend is going."
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <CostOverTimeChart data={data.timeseries} bucket={bucket} />
          <DimensionBreakdownChart data={data} measure="cost" />
        </div>
      </AnalyticsSection>

      {budgetStatus ? (
        <CostSpendForecastSection enabled={budgetEnabled} />
      ) : null}

      <SpendInsights data={data} />
    </>
  );
}
