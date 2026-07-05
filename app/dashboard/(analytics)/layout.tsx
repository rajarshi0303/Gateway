import { auth } from "@clerk/nextjs/server";

import { AnalyticsNavToolbar } from "@/components/dashboard/analytics-nav-toolbar";

export default async function AnalyticsViewsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { orgRole } = await auth();
  const isAdmin = orgRole === "org:admin";

  return (
    <div className="flex h-full min-h-0 flex-col">
      <AnalyticsNavToolbar showQualityLink={isAdmin} />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
