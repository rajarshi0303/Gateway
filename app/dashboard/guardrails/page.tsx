import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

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

// Model catalog for the Cost-aware routing candidate picker. Failure is non-fatal —
// the picker falls back to "use all configured models" (empty candidate list).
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
    const res = (await backend.get("/guardrails/violations?limit=50")) as {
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
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
            <ShieldCheck className="size-5 text-brand-strong" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Guardrails
            </h1>
            <p className="text-xs text-muted-foreground">
              Safety · Privacy · Usage controls — enforced on every request
            </p>
          </div>
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col gap-10 px-6 py-8 sm:px-8">
        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <GuardrailsForm initialSettings={settings} catalog={catalog} />
        )}

        <section className="flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Recent violations
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                The 50 most recent guardrail actions across all API requests.
              </p>
            </div>
          </div>
          <GuardrailViolationsTable rows={violations} />
        </section>
      </div>
    </main>
  );
}
