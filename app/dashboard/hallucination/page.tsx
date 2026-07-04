import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ScanSearch } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend } from "@/lib/backend/client";
import {
  hallucinationSettingsSchema,
  type HallucinationSettings,
} from "@/lib/validations/hallucination";
import { HallucinationForm } from "./hallucination-form";
import { HallucinationEvaluations } from "./hallucination-evaluations";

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

  return (
    <main className="flex h-full min-h-0 flex-col">
      <DashboardPageHeader
        icon={ScanSearch}
        title="Hallucination Detection"
        description="Asynchronous LLM-as-a-Judge confidence scoring for sampled responses"
        badge={
          settings.enabled
            ? { label: `Sampling ${settings.sampleRate}%`, variant: "live" }
            : { label: "Disabled" }
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-6 py-8 sm:px-8">
          {error ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          ) : (
            <>
              {/* Configuration */}
              <section className="flex flex-col gap-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Configuration
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Enable detection and choose what share of successful
                    responses to evaluate. Evaluation is fully asynchronous and
                    never affects request latency.
                  </p>
                </div>
                <HallucinationForm initialSettings={settings} />
              </section>

              {/* Recent evaluations + stats */}
              <section className="flex flex-col gap-4">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    Recent evaluations
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Confidence percentage (higher is more trustworthy), risk level,
                    and the judge&apos;s explanation for each evaluated request.
                  </p>
                </div>
                <HallucinationEvaluations />
              </section>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
