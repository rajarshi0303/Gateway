import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { DataTable } from "@/components/data-table";
import { columns, type RequestLog } from "./columns";

// TODO: replace with a real fetch once GET /request-logs ships in the backend.
const PLACEHOLDER_ROWS: RequestLog[] = [];

export default async function RequestLogsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-8 py-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Request logs
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Every call proxied through AI Gate. Token counts, latency, and cost
          are recorded per row.
        </p>
      </header>

      <DataTable
        columns={columns}
        data={PLACEHOLDER_ROWS}
        emptyMessage="No requests logged yet. Make a call through the gateway to see it appear here."
      />
    </main>
  );
}
