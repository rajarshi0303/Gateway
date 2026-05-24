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
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white/80 px-4 backdrop-blur dark:border-zinc-800 dark:bg-black/80">
          <SidebarTrigger />
          <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />
          <span className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
            {orgName}
          </span>
        </header>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
