import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { CircleDollarSign } from "lucide-react";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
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
    <DashboardPage>
      <DashboardPageHeader
        icon={CircleDollarSign}
        title="Cost governance"
        description="Set monthly caps, alert thresholds, and over-budget policy. Live spend and forecast stay on Cost Analytics."
        badge={headerBadge(data.settings, data.status)}
      />

      <DashboardPageBody>
        <DashboardPageFrame width="full" className="gap-0">
          {error ? (
            <DashboardAlert>{error}</DashboardAlert>
          ) : (
            <CostGovernanceShell
              settings={data.settings}
              status={data.status}
              recentActions={data.recentActions}
              recentAnomalies={data.recentAnomalies}
              catalog={catalog}
            />
          )}
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
