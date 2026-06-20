import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { BarChart3, CircleDollarSign, TrendingUp } from "lucide-react";

import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend } from "@/lib/backend/client";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import {
  budgetResponseSchema,
  type BudgetAction,
  type BudgetResponse,
  type BudgetSettings,
  type BudgetStatus,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-rules/create-rule-dialog";
import { CostGovernanceForm } from "./cost-governance-form";
import { BudgetStatusPanel } from "./budget-status";
import { BillingHistory } from "./billing-history";
import { ForecastPanel } from "./forecast-panel";
import { CostGovernanceBestPractices } from "./cost-governance-best-practices";
import {
  CostGovernanceOverview,
  CostGovernancePipeline,
  CostGovernanceSetupBanner,
  headerBadge,
} from "./cost-governance-overview";

type ProviderKeysResponse = { data: Array<{ provider: string }> };

const EMPTY: BudgetResponse = {
  settings: {
    enabled: false,
    monthly_limit_usd: null,
    enforcement_policy: "notify_only",
    alert_thresholds: [80, 90, 100],
    fallback_provider: null,
    fallback_model: null,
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

function ConfigurationSection({
  settings,
  catalog,
}: {
  settings: BudgetSettings;
  catalog: CatalogModel[];
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5 px-1">
        <CircleDollarSign className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Configuration
        </h2>
      </div>
      <CostGovernanceForm initialSettings={settings} catalog={catalog} />
    </section>
  );
}

function BudgetStatusSection({
  status,
  recentActions,
}: {
  status: BudgetStatus;
  recentActions: BudgetAction[];
}) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5 px-1">
        <BarChart3 className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Budget status
        </h2>
        <span className="rounded-full border border-emerald-200/60 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400">
          Live
        </span>
      </div>
      <p className="px-1 text-xs text-muted-foreground">
        Current period spend, enforcement status, and billing history.
      </p>
      <BudgetStatusPanel status={status} recentActions={recentActions} />
      <BillingHistory />
    </section>
  );
}

function ForecastSection({ enabled }: { enabled: boolean }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5 px-1">
        <TrendingUp className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Spend forecast
        </h2>
        <span className="rounded-full border border-brand-border/50 bg-brand-subtle/60 px-2 py-0.5 text-[10px] font-semibold text-brand-strong">
          Daily
        </span>
      </div>
      <p className="px-1 text-xs text-muted-foreground">
        Projected month-end cost · updated daily based on usage trends.
      </p>
      <ForecastPanel enabled={enabled} />
    </section>
  );
}

export default async function CostGovernancePage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const [{ data, error }, catalog] = await Promise.all([
    fetchBudget(),
    fetchCatalog(),
  ]);

  const enabled = data.settings.enabled;

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={CircleDollarSign}
        title="Cost governance"
        description="Monthly budgets · Spend alerts · Enforcement policies"
        badge={headerBadge(data.settings, data.status)}
      />

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        {error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : enabled ? (
          <>
            <CostGovernanceOverview
              settings={data.settings}
              status={data.status}
              recentActions={data.recentActions}
            />
            <CostGovernancePipeline />
            <ConfigurationSection settings={data.settings} catalog={catalog} />
            <BudgetStatusSection
              status={data.status}
              recentActions={data.recentActions}
            />
            <ForecastSection enabled />
            <CostGovernanceBestPractices />
          </>
        ) : (
          <>
            <CostGovernanceSetupBanner />
            <CostGovernanceOverview
              settings={data.settings}
              status={data.status}
              recentActions={data.recentActions}
            />
            <CostGovernancePipeline />
            <ConfigurationSection settings={data.settings} catalog={catalog} />
            <CostGovernanceBestPractices />
          </>
        )}
      </div>
    </main>
  );
}
