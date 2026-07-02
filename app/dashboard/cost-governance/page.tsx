import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { CircleDollarSign } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend } from "@/lib/backend/client";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  budgetResponseSchema,
  type BudgetResponse,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-policies/types";
import { headerBadge } from "./cost-governance-overview";
import { CostGovernanceShell } from "./cost-governance-shell";

type ProviderKeysResponse = { data: Array<{ provider: string }> };

const EMPTY: BudgetResponse = {
  settings: {
    enabled: false,
    monthly_limit_usd: null,
    enforcement_policy: "notify_only",
    alert_thresholds: [80, 90, 100],
    fallback_provider: null,
    fallback_model: null,
    anomaly_enabled: false,
    anomaly_threshold_multiplier: 3,
    anomaly_min_daily_spend_usd: 1,
  },
  status: {
    periodStart: "",
    spendUsd: 0,
    limitUsd: null,
    remainingUsd: null,
    usagePercent: null,
    overBudget: false,
    policy: "notify_only",
  },
  recentActions: [],
  recentAnomalies: [],
};

async function fetchBudget(): Promise<{ data: BudgetResponse; error: string | null }> {
  try {
    const res = (await backend.get("/budgets")) as { data?: unknown };
    const parsed = budgetResponseSchema.safeParse(res?.data);
    return { data: parsed.success ? parsed.data : EMPTY, error: null };
  } catch {
    return { data: EMPTY, error: "Failed to load budget settings." };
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

export default async function CostGovernancePage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const [{ data, error }, catalog] = await Promise.all([
    fetchBudget(),
    fetchCatalog(),
  ]);

  return (
    <main className="flex h-full min-h-0 flex-col">
      <DashboardPageHeader
        icon={CircleDollarSign}
        title="Cost governance"
        description="Monthly caps, threshold alerts, and over-budget policies for your organization"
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
              status={data.status}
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
