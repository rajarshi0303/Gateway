import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { RequestLogsTable } from "./request-logs-table";

export default async function RequestLogsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  return (
    <main className="flex h-full min-h-0 flex-col">
      <Suspense
        fallback={
          <div className="h-96 animate-pulse border-b border-border/50 bg-muted/20" />
        }
      >
        <RequestLogsTable />
      </Suspense>
    </main>
  );
}
