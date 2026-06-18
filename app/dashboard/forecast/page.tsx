import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { ForecastPanel } from "./forecast-panel";

// Dedicated Cost Forecast page. Admin-only, matching the forecast read API
// (GET /api/budgets/forecast requires org:admin) and the Cost Governance page.
export default async function ForecastPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-8 py-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Cost Forecast
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          A daily projection of your organization&apos;s month-end AI spend — overall and by
          provider and model — based on usage so far this month. The projection is compared against
          your Cost Governance budget target and thresholds. Configure the budget on the{" "}
          <a href="/dashboard/cost-governance" className="underline">
            Cost Governance
          </a>{" "}
          page.
        </p>
      </div>

      <ForecastPanel />
    </main>
  );
}
