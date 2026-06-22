import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Settings, TriangleAlert } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { getOrgLogPayloads } from "@/lib/org-settings";
import { LogPayloadsToggle } from "./log-payloads-toggle";

async function fetchLogPayloads(
  orgId: string,
): Promise<{ value: boolean; error: string | null }> {
  try {
    return { value: await getOrgLogPayloads(orgId), error: null };
  } catch {
    return { value: false, error: "Failed to load organization settings." };
  }
}

export default async function SettingsPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { value, error } = await fetchLogPayloads(orgId);

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={Settings}
        title="Organization settings"
        description="Platform-wide behavior · Applies to every request"
      />

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-8 py-8">
        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        ) : (
          <section className="axion-card flex flex-col gap-5 rounded-xl border border-border/60 bg-card p-6 shadow-sm">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Request &amp; response payload logging
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                When enabled, Axion stores the full request body (prompts and
                messages) and the full response body for every call, alongside
                the usual token and cost metrics.
              </p>
            </div>

            <div className="flex items-start gap-2.5 rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p>
                Payloads may contain sensitive or personal data and can
                significantly increase storage usage. Only enable this if your
                organization is comfortable retaining prompt and completion
                content. Disabled by default.
              </p>
            </div>

            <LogPayloadsToggle initialEnabled={value} />
          </section>
        )}
      </div>
    </main>
  );
}
