import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend } from "@/lib/backend/client";
import {
  guardrailSettingsSchema,
  type GuardrailSettings,
  type GuardrailViolationStats,
} from "@/lib/validations/guardrails";
import { headerBadge } from "./guardrails-overview";
import { GuardrailsShell } from "./guardrails-shell";

const EMPTY_SETTINGS: GuardrailSettings = { enabled: false, config: {} };

const EMPTY_STATS: GuardrailViolationStats = {
  today: 0,
  week: 0,
  blocked: 0,
  total: 0,
};

async function fetchSettings(): Promise<{
  settings: GuardrailSettings;
  error: string | null;
}> {
  try {
    const res = (await backend.get("/guardrails")) as { data?: unknown };
    const parsed = guardrailSettingsSchema.safeParse(res?.data);
    return { settings: parsed.success ? parsed.data : EMPTY_SETTINGS, error: null };
  } catch {
    return { settings: EMPTY_SETTINGS, error: "Failed to load guardrail settings." };
  }
}

async function fetchViolationStats(): Promise<GuardrailViolationStats> {
  try {
    const res = (await backend.get("/guardrails/violations/stats")) as {
      data?: GuardrailViolationStats;
    };
    return res?.data ?? EMPTY_STATS;
  } catch {
    return EMPTY_STATS;
  }
}

export default async function GuardrailsPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const [{ settings, error }, stats] = await Promise.all([
    fetchSettings(),
    fetchViolationStats(),
  ]);

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={ShieldCheck}
        title="Guardrails"
        description="PII screening, prompt injection detection, and token limits for your organization"
        badge={headerBadge(settings)}
      />

      <DashboardPageBody>
        <DashboardPageFrame width="full" className="gap-0">
          {error ? (
            <DashboardAlert>{error}</DashboardAlert>
          ) : (
            <GuardrailsShell settings={settings} stats={stats} />
          )}
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
