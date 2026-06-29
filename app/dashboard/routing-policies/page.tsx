import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { RoutingPoliciesToolbar } from "@/components/dashboard/routing-policies-toolbar";
import { backend, BackendError } from "@/lib/backend/client";
import { PolicyFormDialog } from "./policy-form-dialog";
import { RoutingPoliciesBestPractices } from "./routing-policies-best-practices";
import {
  RoutingPoliciesEmptyBanner,
  RoutingPoliciesOverview,
  RoutingPoliciesSetupBanner,
} from "./routing-policies-overview";
import { RoutingPoliciesQuickStart } from "./routing-policies-quick-start";
import { RoutingPoliciesTable } from "./routing-policies-table";
import type { CatalogModel, RoutingPolicyRow } from "./types";

type PoliciesResponse = { data: RoutingPolicyRow[] };
type ProviderKeysResponse = { data: Array<{ provider: string }> };
// The routing catalog is the backend's single source of truth for which models a
// policy may reference — the POST /routing-policies handler validates preferred /
// pinned models against the same list. Source the pickers from here so a model
// can never be selectable yet rejected on save.
type CatalogResponse = { data: Array<{ provider: string; model: string }> };

async function fetchRoutingData(): Promise<{
  rows: RoutingPolicyRow[];
  catalog: CatalogModel[];
  error: string | null;
}> {
  try {
    const [policiesRes, providerKeysRes, catalogRes] = await Promise.all([
      backend.get("/routing-policies") as Promise<PoliciesResponse>,
      (backend.get("/provider-keys") as Promise<ProviderKeysResponse>).catch(
        () => ({ data: [] as Array<{ provider: string }> }),
      ),
      backend.get("/routing-policies/catalog") as Promise<CatalogResponse>,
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

    return { rows: policiesRes.data ?? [], catalog, error: null };
  } catch (err) {
    const message =
      err instanceof BackendError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Failed to load routing policies.";
    return { rows: [], catalog: [], error: message };
  }
}

function toolbarStatusLabel(rows: RoutingPolicyRow[]) {
  const enabled = rows.filter((r) => r.enabled).length;
  if (rows.length === 0) return "No policies yet";
  if (enabled > 0) return `${enabled} active · ${rows.length} total`;
  return `${rows.length} policies · all disabled`;
}

export default async function RoutingPoliciesPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { rows, catalog, error } = await fetchRoutingData();
  const hasPolicies = rows.length > 0;

  return (
    <main className="flex h-full min-h-0 flex-col">
      <RoutingPoliciesToolbar
        statusLabel={toolbarStatusLabel(rows)}
        actions={<PolicyFormDialog catalog={catalog} />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-8xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
          {error ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          ) : (
            <>
              <RoutingPoliciesSetupBanner catalogSize={catalog.length} />

              {hasPolicies ? (
                <RoutingPoliciesOverview rows={rows} catalog={catalog} />
              ) : (
                <RoutingPoliciesEmptyBanner />
              )}

              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2.5 px-1">
                  <h2 className="text-sm font-semibold tracking-tight text-foreground">
                    Your policies
                  </h2>
                  {hasPolicies ? (
                    <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {rows.length}
                    </span>
                  ) : null}
                </div>
                <RoutingPoliciesTable rows={rows} catalog={catalog} />
              </section>

              <RoutingPoliciesQuickStart />
              <RoutingPoliciesBestPractices />
            </>
          )}
        </div>
      </div>
    </main>
  );
}
