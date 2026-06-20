import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ScrollText, ShieldCheck } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend } from "@/lib/backend/client";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  guardrailSettingsSchema,
  type GuardrailSettings,
  type GuardrailViolation,
} from "@/lib/validations/guardrails";
import { GuardrailsForm } from "./guardrails-form";
import type { CatalogModel } from "../routing-rules/create-rule-dialog";
import { GuardrailViolationsTable } from "./violations-table";
import { GuardrailsBestPractices } from "./guardrails-best-practices";
import {
  GuardrailsOverview,
  GuardrailsPipeline,
  GuardrailsSetupBanner,
  headerBadge,
  RECENT_VIOLATIONS_LIMIT,
} from "./guardrails-overview";

const EMPTY_SETTINGS: GuardrailSettings = { enabled: false, config: {} };

type ProviderKeysResponse = { data: Array<{ provider: string }> };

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

async function fetchCatalog(): Promise<CatalogModel[]> {
  try {
    const supabase = getSupabaseAdmin();
    const [providerKeysRes, { data: models, error: dbError }] = await Promise.all([
      (backend.get("/provider-keys") as Promise<ProviderKeysResponse>).catch(
        () => ({ data: [] as Array<{ provider: string }> }),
      ),
      supabase
        .from("model_pricing")
        .select("model_name, provider")
        .in("provider", ["openai", "anthropic"])
        .order("provider")
        .order("model_name"),
    ]);
    if (dbError) return [];
    const connectedProviders = new Set(
      (providerKeysRes.data ?? []).map((k) => k.provider),
    );
    return (models ?? [])
      .filter((m) => connectedProviders.has(m.provider))
      .map((m) => ({
        model: m.model_name,
        provider: m.provider as "openai" | "anthropic",
      }));
  } catch {
    return [];
  }
}

async function fetchViolations(): Promise<GuardrailViolation[]> {
  try {
    const res = (await backend.get(
      `/guardrails/violations?limit=${RECENT_VIOLATIONS_LIMIT}`,
    )) as {
      data?: GuardrailViolation[];
    };
    return res?.data ?? [];
  } catch {
    return [];
  }
}

export default async function GuardrailsPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const [{ settings, error }, violations, catalog] = await Promise.all([
    fetchSettings(),
    fetchViolations(),
    fetchCatalog(),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={ShieldCheck}
        title="Guardrails"
        description="Safety · Privacy · Usage controls — enforced on every request"
        badge={headerBadge(settings)}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        {error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <>
            {!settings.enabled ? <GuardrailsSetupBanner /> : null}

            <GuardrailsOverview settings={settings} violations={violations} />

            <section className="flex flex-col gap-4">
              <div className="flex items-center gap-2.5 px-1">
                <ShieldCheck className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Configuration
                </h2>
              </div>
              <GuardrailsForm initialSettings={settings} catalog={catalog} />
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5 px-1">
                <ScrollText className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Recent violations
                </h2>
                {violations.length > 0 ? (
                  <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {violations.length}
                  </span>
                ) : null}
              </div>
              <p className="px-1 text-xs text-muted-foreground">
                The {RECENT_VIOLATIONS_LIMIT} most recent guardrail actions across
                all API requests.
                Reasons never contain matched content.
              </p>
              <GuardrailViolationsTable rows={violations} />
            </section>

            <GuardrailsPipeline />

            <GuardrailsBestPractices />
          </>
        )}
      </div>
    </main>
  );
}
