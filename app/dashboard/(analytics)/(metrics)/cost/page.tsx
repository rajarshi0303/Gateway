import { DashboardAlert } from "@/components/dashboard/page-alert";
import { DashboardPageFrame } from "@/components/dashboard/page-frame";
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
        <div className="pt-6">
          <DashboardPageFrame width="full" className="gap-0 py-0">
            <DashboardAlert>{budgetError}</DashboardAlert>
          </DashboardPageFrame>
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
