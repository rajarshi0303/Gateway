import { auth } from "@clerk/nextjs/server";
import { LayoutDashboard } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { AnalyticsOverview } from "./analytics-overview";
import { BudgetWidget } from "./budget-widget";
import { QuickActions } from "./quick-actions";

export default async function DashboardPage() {
  await syncUser();
  await syncOrganization();
  const { orgRole } = await auth();
  const isAdmin = orgRole === "org:admin";

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={LayoutDashboard}
        title="Dashboard"
        description="Usage, cost, and reliability across your AI gateway"
        badge={{ label: "Live", variant: "live" }}
      />

      <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        <QuickActions isAdmin={isAdmin} />
        <BudgetWidget />
        <AnalyticsOverview />
      </div>
    </main>
  );
}
