import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { backend } from "@/lib/backend/client";
import {
  guardrailSettingsSchema,
  type GuardrailSettings,
  type GuardrailViolation,
} from "@/lib/validations/guardrails";
import { GuardrailsForm } from "./guardrails-form";
import type { CatalogModel } from "../routing-rules/create-rule-dialog";
import { GuardrailViolationsTable } from "./violations-table";

const EMPTY_SETTINGS: GuardrailSettings = { enabled: false, config: {} };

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

// Model catalog for the Cost-aware routing candidate picker. Same endpoint the
// routing-rules page uses. Failure is non-fatal — the picker just falls back to
// "use all configured models" (an empty candidate list), so guardrails still load.
async function fetchCatalog(): Promise<CatalogModel[]> {
  try {
    const res = (await backend.get("/routing-rules/catalog")) as {
      data?: CatalogModel[];
    };
    return res?.data ?? [];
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

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-8 py-8">
        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}
          </div>
        ) : (
          <GuardrailsForm initialSettings={settings} catalog={catalog} />
        )}

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">
              Recent violations
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              The 50 most recent guardrail actions (detect, warn, mask, block).
              Reasons are redacted — they never contain the matched content.
            </p>
          </div>
          <GuardrailViolationsTable rows={violations} />
        </section>
      </div>
    </main>
  );
}
