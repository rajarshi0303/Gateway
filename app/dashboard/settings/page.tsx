import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Settings, TriangleAlert } from "lucide-react";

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
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
            <Settings className="size-5 text-brand-strong" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Organization settings
            </h1>
            <p className="text-xs text-muted-foreground">
              Gateway-wide behavior · Applies to every request
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-8 py-8">
      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      ) : (
        <section className="flex flex-col gap-5 rounded-lg border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
          <div>
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">
              Request &amp; response payload logging
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              When enabled, the gateway stores the full request body (prompts
              and messages) and the full response body for every call, alongside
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
