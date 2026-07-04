import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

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

  return (
    <main className="flex h-full min-h-0 flex-col">
      {error ? (
        <>
          <div className="border-b border-border/50 px-6 py-4 sm:px-8">
            <p className="text-sm font-semibold text-foreground">
              Hallucination Detection
            </p>
          </div>
          <div className="mx-auto w-full max-w-screen-2xl px-6 py-8 sm:px-8">
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          </div>
        </>
      ) : (
        <HallucinationPageClient settings={settings} />
      )}
    </main>
  );
}
