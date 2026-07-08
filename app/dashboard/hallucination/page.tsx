import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ScanSearch } from "lucide-react";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend } from "@/lib/backend/client";
import {
  hallucinationSettingsSchema,
  type HallucinationSettings,
} from "@/lib/validations/hallucination";
import { HallucinationPageClient } from "./hallucination-page-client";

const EMPTY_SETTINGS: HallucinationSettings = { enabled: false, sampleRate: 10 };

async function fetchSettings(): Promise<{
  settings: HallucinationSettings;
  error: string | null;
}> {
  try {
    const res = (await backend.get("/hallucination")) as { data?: unknown };
    const parsed = hallucinationSettingsSchema.safeParse(res?.data);
    return {
      settings: parsed.success ? parsed.data : EMPTY_SETTINGS,
      error: null,
    };
  } catch {
    return {
      settings: EMPTY_SETTINGS,
      error: "Failed to load hallucination detection settings.",
    };
  }
}

export default async function HallucinationPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { settings, error } = await fetchSettings();

  if (error) {
    return (
      <DashboardPage>
        <DashboardPageHeader
          icon={ScanSearch}
          title="Hallucination Detection"
          description="Asynchronous LLM-as-a-Judge confidence scoring for sampled responses"
        />
        <DashboardPageBody>
          <DashboardPageFrame width="full">
            <DashboardAlert>{error}</DashboardAlert>
          </DashboardPageFrame>
        </DashboardPageBody>
      </DashboardPage>
    );
  }

  return <HallucinationPageClient settings={settings} />;
}
