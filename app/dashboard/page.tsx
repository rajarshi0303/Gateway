import { syncUser } from "@/lib/sync-user";
import { syncOrganization } from "@/lib/sync-organization";
import { AnalyticsOverview } from "./analytics-overview";
import { BudgetWidget } from "./budget-widget";

export default async function DashboardPage() {
  await syncUser();
  await syncOrganization();

  return (
    <main className="flex w-full flex-1 flex-col gap-6 px-6 py-8 sm:px-8">
      <BudgetWidget />
      <AnalyticsOverview />
    </main>
  );
}
