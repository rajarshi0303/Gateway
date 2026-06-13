import { syncUser } from "@/lib/sync-user";
import { syncOrganization } from "@/lib/sync-organization";
import { AnalyticsOverview } from "./analytics-overview";

export default async function DashboardPage() {
  await syncUser();
  await syncOrganization();

  return (
    <main className="flex w-full flex-1 flex-col px-6 py-8 sm:px-8">
      <AnalyticsOverview />
    </main>
  );
}
