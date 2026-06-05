import { currentUser } from "@clerk/nextjs/server";
import { syncUser } from "@/lib/sync-user";
import { syncOrganization } from "@/lib/sync-organization";
import { AnalyticsOverview } from "./analytics-overview";

export default async function DashboardPage() {
  await syncUser();
  await syncOrganization();
  const user = await currentUser();

  const name =
    user?.firstName ??
    user?.username ??
    user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ??
    "there";

  return (
    <main className="flex w-full flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
      {/* ── Page header ── */}
      <header className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-7 shadow-sm">
        {/* Decorative radial glow — barely visible, adds depth */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/5 blur-3xl dark:bg-indigo-400/8" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 h-48 w-48 rounded-full bg-fuchsia-500/5 blur-2xl dark:bg-fuchsia-400/6" />

        <div className="relative flex flex-col gap-3">
          {/* Live indicator */}
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
              </span>
              Live
            </span>
          </div>

          {/* Greeting */}
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {name}
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Monitor AI usage, cost, and reliability across every call proxied
              through your gateway.
            </p>
          </div>
        </div>
      </header>

      <AnalyticsOverview />
    </main>
  );
}
