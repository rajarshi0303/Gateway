import { currentUser } from "@clerk/nextjs/server";
import { syncUser } from "@/lib/sync-user";
import { syncOrganization } from "@/lib/sync-organization";
import { AnalyticsOverview } from "./analytics-overview";

export default async function DashboardPage() {
  // Keep the identity-mirroring side effects that ran here before — this is the
  // first authenticated page most users land on after sign-in.
  await syncUser();
  await syncOrganization();
  const user = await currentUser();

  return (
    <main className="flex w-full flex-1 flex-col gap-6 px-8 py-12">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Welcome, {user?.firstName ?? user?.username ?? "friend"}
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Usage, cost, and latency across every call proxied through AI Gate.
        </p>
      </header>

      <AnalyticsOverview />
    </main>
  );
}
