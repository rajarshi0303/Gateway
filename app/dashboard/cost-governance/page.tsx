import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { CircleDollarSign } from "lucide-react";

import { backend } from "@/lib/backend/client";
import {
  budgetResponseSchema,
  type BudgetResponse,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-rules/create-rule-dialog";
import { CostGovernanceForm } from "./cost-governance-form";
import { BudgetStatusPanel } from "./budget-status";
import { BillingHistory } from "./billing-history";
import { ForecastPanel } from "./forecast-panel";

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

// Model catalog for the fallback-model picker — same endpoint the routing-rules
// page uses. Failure is non-fatal; the picker just shows "catalog unavailable".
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

export default async function CostGovernancePage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const [{ data, error }, catalog] = await Promise.all([
    fetchBudget(),
    fetchCatalog(),
  ]);

  return (
    <main className="flex w-full flex-1 flex-col">
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
            <CircleDollarSign className="size-5 text-brand-strong" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Cost governance
            </h1>
            <p className="text-xs text-muted-foreground">
              Monthly budgets · Spend alerts · Enforcement policies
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
          <>
            {data.settings.enabled && (
              <section className="flex flex-col gap-4">
                <h2 className="text-base font-semibold text-black dark:text-zinc-50">
                  Budget status
                </h2>
                <BudgetStatusPanel
                  status={data.status}
                  recentActions={data.recentActions}
                />
                <BillingHistory />
              </section>
            )}

            <section className="flex flex-col gap-4">
              <h2 className="text-base font-semibold text-black dark:text-zinc-50">
                Spend forecast
              </h2>
              <ForecastPanel />
            </section>

            <CostGovernanceForm initialSettings={data.settings} catalog={catalog} />
          </>
        )}
      </div>
    </main>
  );
}
