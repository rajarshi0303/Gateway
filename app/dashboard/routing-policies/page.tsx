import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Workflow } from "lucide-react";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend, BackendError } from "@/lib/backend/client";
import { PolicyFormDialog } from "./policy-form-dialog";
import {
  RoutingPoliciesDefaultPrompt,
  RoutingPoliciesSetupBanner,
} from "./routing-policies-overview";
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

function headerBadge(rows: RoutingPolicyRow[]) {
  const enabled = rows.filter((r) => r.enabled).length;
  if (rows.length === 0) return { label: "No policies yet" };
  if (enabled > 0) {
    return {
      label: `${enabled} active · ${rows.length} total`,
      variant: "live" as const,
    };
  }
  return { label: `${rows.length} policies · all disabled` };
}

export default async function RoutingPoliciesPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { rows, catalog, error } = await fetchRoutingData();
  const hasPolicies = rows.length > 0;
  const hasDefaultPolicy = rows.some((r) => r.is_default);

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={Workflow}
        title="Intelligent routing"
        description="Feature-based routing with preferred and pinned models for auto requests"
        badge={headerBadge(rows)}
        actions={
          <PolicyFormDialog
            catalog={catalog}
            hasExistingDefault={rows.some((r) => r.is_default)}
            createAs="feature"
          />
        }
      />

      <DashboardPageBody>
        <DashboardPageFrame width="full">
          {error ? (
            <DashboardAlert>{error}</DashboardAlert>
          ) : (
            <>
              <RoutingPoliciesSetupBanner catalogSize={catalog.length} />

              {hasPolicies && !hasDefaultPolicy ? (
                <RoutingPoliciesDefaultPrompt catalog={catalog} />
              ) : null}

              <RoutingPoliciesTable rows={rows} catalog={catalog} />
            </>
          )}
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
