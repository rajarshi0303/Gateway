import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ScrollText } from "lucide-react";

import { RequestLogsTable } from "./request-logs-table";

export default async function RequestLogsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  return (
    <main className="flex w-full flex-1 flex-col">
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
            <ScrollText className="size-5 text-brand-strong" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Request logs
            </h1>
            <p className="text-xs text-muted-foreground">
              Token counts · Latency · Cost — click any row to inspect its payload
            </p>
          </div>
        </div>
      </div>

      {/* Content area — subtle dot grid gives the monitoring page a technical, instrument-like feel */}
      <div
        className="flex w-full flex-1 flex-col gap-4 px-4 py-6"
        style={{
          backgroundImage:
            "radial-gradient(circle, oklch(0.87 0.012 60 / 0.55) 1px, transparent 1px)",
          backgroundSize: "20px 20px",
        }}
      >
        {/* Suspense is required by Next.js App Router when a client component
            uses useSearchParams — without it the page would deopt to full
            client-side rendering. The fallback shows only during SSR hydration. */}
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
          <RequestLogsTable />
        </Suspense>
      </div>
    </main>
  );
}
