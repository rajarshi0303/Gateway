import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { CircleDollarSign } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend } from "@/lib/backend/client";
import { fetchBudgetResponse } from "../fetch-budget";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { CatalogModel } from "../routing-policies/types";
import { headerBadge } from "./cost-governance-overview";
import { CostGovernanceShell } from "./cost-governance-shell";

type ProviderKeysResponse = { data: Array<{ provider: string }> };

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

export default async function CostGovernancePage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const [{ data, error }, catalog] = await Promise.all([
    fetchBudgetResponse(),
    fetchCatalog(),
  ]);

  return (
    <main className="flex h-full min-h-0 flex-col">
      <DashboardPageHeader
        icon={CircleDollarSign}
        title="Cost governance"
        description="Monthly caps, threshold alerts, and over-budget policies for your organization. Live budget status and spend forecast live on Cost Analytics."
        badge={headerBadge(data.settings, data.status)}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col px-6 py-8 sm:px-8">
          {error ? (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          ) : (
            <CostGovernanceShell
              settings={data.settings}
              recentActions={data.recentActions}
              recentAnomalies={data.recentAnomalies}
              catalog={catalog}
            />
          )}
        </div>
      </div>
    </main>
  );
}
