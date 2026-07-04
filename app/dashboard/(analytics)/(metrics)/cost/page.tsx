import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { AnomalyWidget } from "../../../anomaly-widget";
import { BudgetWidget } from "../../../budget-widget";
import { CostAnalyticsView } from "../cost-analytics-view";

export default async function CostAnalyticsPage() {
  await syncUser();
  await syncOrganization();

  return (
    <CostAnalyticsView
      budgetSlot={<BudgetWidget />}
      anomalySlot={<AnomalyWidget />}
    />
  );
}
