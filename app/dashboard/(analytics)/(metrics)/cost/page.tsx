import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { fetchBudgetResponse } from "../../../fetch-budget";
import { AnomalyWidget } from "../../../anomaly-widget";
import { BudgetWidget } from "../../../budget-widget";
import { CostAnalyticsView } from "../cost-analytics-view";

export default async function CostAnalyticsPage() {
  await syncUser();
  await syncOrganization();

  const { data: budgetData, error: budgetError } = await fetchBudgetResponse();

  return (
    <>
      {budgetError ? (
        <div className="mx-auto w-full max-w-screen-2xl px-6 pt-6 sm:px-8">
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {budgetError}
          </div>
        </div>
      ) : null}
      <CostAnalyticsView
        budgetSlot={
          budgetData.settings.enabled ? <BudgetWidget /> : null
        }
        anomalySlot={
          budgetData.recentAnomalies.length > 0 ? <AnomalyWidget /> : null
        }
        budgetStatus={budgetData.status}
        budgetEnabled={budgetData.settings.enabled}
      />
    </>
  );
}
