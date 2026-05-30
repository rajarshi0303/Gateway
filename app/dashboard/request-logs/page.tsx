import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { RequestLogsTable } from "./request-logs-table";

export default async function RequestLogsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  return (
    <main className="flex w-full flex-1 flex-col gap-6 px-8 py-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Request logs
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Every call proxied through AI Gate. Token counts, latency, and cost
          are recorded per row.
        </p>
      </header>

      <RequestLogsTable />
    </main>
  );
}
