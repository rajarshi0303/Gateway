import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Settings } from "lucide-react";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { DashboardSurface } from "@/components/dashboard/surface";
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
    <DashboardPage>
      <DashboardPageHeader
        icon={Settings}
        title="Organization settings"
        description="Platform-wide behavior · Applies to every request"
      />

      <DashboardPageBody>
        <DashboardPageFrame width="form" gap="lg">
          {error ? (
            <DashboardAlert>{error}</DashboardAlert>
          ) : (
            <DashboardSurface className="axion-card flex flex-col gap-5 p-6 sm:p-7">
              <div>
                <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
                  Request &amp; response payload logging
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  When enabled, Axion stores the full request body (prompts and
                  messages) and the full response body for every call, alongside
                  the usual token and cost metrics.
                </p>
              </div>

              <DashboardAlert variant="warning">
                Payloads may contain sensitive or personal data and can
                significantly increase storage usage. Only enable this if your
                organization is comfortable retaining prompt and completion
                content. Disabled by default.
              </DashboardAlert>

              <LogPayloadsToggle initialEnabled={value} />
            </DashboardSurface>
          )}
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
