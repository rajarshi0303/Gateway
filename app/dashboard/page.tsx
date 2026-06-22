import { LayoutDashboard } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { AnalyticsOverview } from "./analytics-overview";
import { BudgetWidget } from "./budget-widget";

export default async function DashboardPage() {
  await syncUser();
  await syncOrganization();

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description="Usage, cost, and reliability across your Axion workspace"
        badge={{ label: "Live", variant: "live" }}
      />

      <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        <BudgetWidget />
        <AnalyticsOverview />
      </div>
    </main>
  );
}
