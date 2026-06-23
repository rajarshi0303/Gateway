import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { syncOrganization } from "@/lib/sync-organization";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ orgRole }, user, membership, cookieStore] = await Promise.all([
    auth(),
    currentUser(),
    syncOrganization(),
    cookies(),
  ]);

  const isAdmin = orgRole === "org:admin";
  const orgName = membership?.org_name ?? "Workspace";
  const primaryEmail = user?.emailAddresses?.[0]?.emailAddress ?? "";
  const userName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim() ||
    user?.username ||
    primaryEmail ||
    "User";
  const userImageUrl = user?.imageUrl ?? null;

  const defaultOpen = cookieStore.get("sidebar_state")?.value !== "false";

  return (
    <SidebarProvider defaultOpen={defaultOpen} className="h-svh overflow-hidden">
      <DashboardSidebar
        isAdmin={isAdmin}
        orgName={orgName}
        userName={userName}
        userEmail={primaryEmail}
        userImageUrl={userImageUrl}
      />
      <SidebarInset className="dashboard-shell flex h-full min-h-0 flex-1 flex-col overflow-hidden">
        <DashboardHeader isAdmin={isAdmin} />
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
