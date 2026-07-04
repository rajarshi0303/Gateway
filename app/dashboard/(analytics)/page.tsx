import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { AnalyticsOverview } from "../analytics-overview";
import { AnomalyWidget } from "../anomaly-widget";
import { BudgetWidget } from "../budget-widget";

export default async function AnalyticsPage() {
  await syncUser();
  await syncOrganization();

  return (
    <main className="flex h-full min-h-0 flex-col">
      <AnalyticsOverview
        budgetSlot={<BudgetWidget />}
        anomalySlot={<AnomalyWidget />}
      />
    </main>
  );
}
