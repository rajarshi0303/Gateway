import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

import { DashboardSidebar } from "@/components/dashboard-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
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
    <SidebarProvider defaultOpen={defaultOpen}>
      <DashboardSidebar
        isAdmin={isAdmin}
        orgName={orgName}
        userName={userName}
        userEmail={primaryEmail}
        userImageUrl={userImageUrl}
      />
      <SidebarInset className="dashboard-shell">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur-md supports-backdrop-filter:bg-background/70">
          <SidebarTrigger className="shrink-0 text-muted-foreground hover:text-foreground" />
          <div className="h-4 w-px bg-border/80" />
          <div className="flex flex-1 items-center gap-2 min-w-0">
            <span className="truncate text-sm font-medium text-foreground">
              {orgName}
            </span>
            <span className="hidden text-muted-foreground/40 sm:block">·</span>
            <span className="hidden text-xs text-muted-foreground sm:block">
              AI Gateway
            </span>
          </div>
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
