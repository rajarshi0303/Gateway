import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ScrollText } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { RequestLogsTable } from "./request-logs-table";

const DAY_MS = 86_400_000;

async function fetch24hRequestCount(orgId: string): Promise<number> {
  try {
    const since = new Date(Date.now() - DAY_MS).toISOString();
    const supabase = getSupabaseAdmin();
    const { count, error } = await supabase
      .from("request_logs")
      .select("*", { count: "exact", head: true })
      .eq("clerk_org_id", orgId)
      .gte("started_at", since);

    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export default async function RequestLogsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const recentCount = await fetch24hRequestCount(orgId);

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={ScrollText}
        title="Request logs"
        description="Token counts · Latency · Cost — click any row to inspect its payload"
        badge={
          recentCount > 0
            ? {
                label: `${recentCount.toLocaleString()} in 24h`,
                variant: "live",
              }
            : { label: "Awaiting traffic" }
        }
      />

      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        <section>
          <Suspense
            fallback={
              <div className="h-96 animate-pulse rounded-xl border border-border/60 bg-muted/40" />
            }
          >
            <RequestLogsTable />
          </Suspense>
        </section>
      </div>
    </main>
  );
}
