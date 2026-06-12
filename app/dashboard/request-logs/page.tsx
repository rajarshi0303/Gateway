import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ScrollText } from "lucide-react";

import { RequestLogsTable } from "./request-logs-table";

export default async function RequestLogsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  return (
    <main className="flex w-full flex-1 flex-col gap-4 px-4 py-6">
      <header className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-subtle text-brand-strong">
          <ScrollText className="size-5" />
        </div>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Request logs
          </h1>
          <p className="text-sm text-muted-foreground">
            Every call proxied through AI Gate — token counts, latency, and cost
            recorded per request. Click any row to inspect its payload.
          </p>
        </div>
      </header>

      {/* Suspense is required by Next.js App Router when a client component
          uses useSearchParams — without it the page would deopt to full
          client-side rendering. The fallback shows only during SSR hydration. */}
      <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
        <RequestLogsTable />
      </Suspense>
    </main>
  );
}
