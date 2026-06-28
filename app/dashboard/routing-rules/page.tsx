import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { RoutingRulesToolbar } from "@/components/dashboard/routing-rules-toolbar";
import { backend, BackendError } from "@/lib/backend/client";
import { CreateRuleDialog, type CatalogModel } from "./create-rule-dialog";
import { RoutingRulesBestPractices } from "./routing-rules-best-practices";
import {
  RoutingRulesEmptyBanner,
  RoutingRulesOverview,
  RoutingRulesSetupBanner,
} from "./routing-rules-overview";
import { RoutingRulesQuickStart } from "./routing-rules-quick-start";
import { RoutingRulesTable, type RoutingRuleRow } from "./routing-rules-table";

type RulesResponse = { data: RoutingRuleRow[] };
type ProviderKeysResponse = { data: Array<{ provider: string }> };
// The routing catalog is the backend's single source of truth for which models a
// routing rule may target — the POST /routing-rules handler validates `action.model`
// against the same list. Source the dropdown from here (not the model_pricing table)
// so a model can never be selectable yet rejected on save.
type CatalogResponse = { data: Array<{ provider: string; model: string }> };

async function fetchRoutingData(): Promise<{
  rows: RoutingRuleRow[];
  catalog: CatalogModel[];
  error: string | null;
}> {
  try {
    const [rulesRes, providerKeysRes, catalogRes] = await Promise.all([
      backend.get("/routing-rules") as Promise<RulesResponse>,
      (backend.get("/provider-keys") as Promise<ProviderKeysResponse>).catch(
        () => ({ data: [] as Array<{ provider: string }> }),
      ),
      backend.get("/routing-rules/catalog") as Promise<CatalogResponse>,
    ]);

    const connectedProviders = new Set(
      (providerKeysRes.data ?? []).map((k) => k.provider),
    );
    const catalog: CatalogModel[] = (catalogRes.data ?? [])
      .filter(
        (m) =>
          (m.provider === "openai" || m.provider === "anthropic") &&
          connectedProviders.has(m.provider),
      )
      .map((m) => ({
        model: m.model,
        provider: m.provider as "openai" | "anthropic",
      }));

    return { rows: rulesRes.data ?? [], catalog, error: null };
  } catch (err) {
    const message =
      err instanceof BackendError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Failed to load intelligent routing rules.";
    return { rows: [], catalog: [], error: message };
  }
}

function toolbarStatusLabel(rows: RoutingRuleRow[]) {
  const enabled = rows.filter((r) => r.enabled).length;
  if (rows.length === 0) return "No rules yet";
  if (enabled > 0) return `${enabled} active · ${rows.length} total`;
  return `${rows.length} rules · all disabled`;
}

export default async function RoutingRulesPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { rows, catalog, error } = await fetchRoutingData();
  const hasRules = rows.length > 0;

  return (
    <main className="flex h-full min-h-0 flex-col">
      <RoutingRulesToolbar
        statusLabel={toolbarStatusLabel(rows)}
        actions={<CreateRuleDialog catalog={catalog} />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-8xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
          {error ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          ) : (
            <>
              <RoutingRulesSetupBanner catalogSize={catalog.length} />

              {hasRules ? (
                <RoutingRulesOverview rows={rows} catalog={catalog} />
              ) : (
                <RoutingRulesEmptyBanner />
              )}

              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5 px-1">
                  <h2 className="text-sm font-semibold tracking-tight text-foreground">
                    Your rules
                  </h2>
                  {hasRules ? (
                    <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {rows.length}
                    </span>
                  ) : null}
                </div>
                <RoutingRulesTable rows={rows} catalog={catalog} />
              </section>

              <RoutingRulesQuickStart />
              <RoutingRulesBestPractices />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
