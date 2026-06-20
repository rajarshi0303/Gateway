import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend, BackendError } from "@/lib/backend/client";
import type { ProviderName } from "@/lib/validations/provider-keys";
import {
  ProviderKeysCards,
  type ProviderKeyRow,
} from "./provider-keys-cards";
import { fetchProviderUsage } from "./fetch-provider-usage";
import { ProviderKeysSetupBanner } from "./provider-keys-overview";
import { ProviderKeysSecurityPanel } from "./provider-keys-security";
import { currentMonthLabel } from "./provider-usage-types";

const PROVIDER_ORDER: ProviderName[] = ["openai", "anthropic"];

type BackendListResponse = {
  data: Array<{
    id: string;
    provider: ProviderName;
    key_preview: string;
    created_at: string;
    updated_at: string;
  }>;
};

async function fetchProviderKeys(): Promise<{
  rows: ProviderKeyRow[];
  error: string | null;
}> {
  try {
    const res = (await backend.get("/provider-keys")) as BackendListResponse;
    const rows: ProviderKeyRow[] = res.data.map((k) => ({
      id: k.id,
      provider: k.provider,
      keyPreview: k.key_preview,
      createdAt: k.created_at,
      updatedAt: k.updated_at,
    }));
    return { rows, error: null };
  } catch (err) {
    const message =
      err instanceof BackendError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Failed to load provider keys.";
    return { rows: [], error: message };
  }
}

export default async function ProviderKeysPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const [{ rows, error }, { usage, error: usageError }] = await Promise.all([
    fetchProviderKeys(),
    fetchProviderUsage(orgId),
  ]);

  const byProvider = new Map(rows.map((r) => [r.provider, r]));
  const providers = PROVIDER_ORDER.map((provider) => ({
    provider,
    row: byProvider.get(provider) ?? null,
  }));
  const connectedCount = rows.length;
  const allConnected = connectedCount === PROVIDER_ORDER.length;
  const monthLabel = currentMonthLabel();

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={KeyRound}
        title="Provider keys"
        description="Bring your own LLM credentials for OpenAI and Anthropic"
        badge={
          allConnected
            ? { label: "Fully connected", variant: "live" }
            : connectedCount > 0
              ? { label: `${connectedCount} of ${PROVIDER_ORDER.length} connected` }
              : { label: "Setup required" }
        }
      />

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        {error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <>
            {usageError ? (
              <div className="rounded-lg border border-border/60 bg-muted/30 px-4 py-2.5 text-xs text-muted-foreground">
                {usageError} Monthly usage sparklines may be incomplete.
              </div>
            ) : null}

            <ProviderKeysSetupBanner
              connectedCount={connectedCount}
              totalProviders={PROVIDER_ORDER.length}
            />
            <ProviderKeysCards
              providers={providers}
              usageByProvider={usage}
              monthLabel={monthLabel}
            />
            <ProviderKeysSecurityPanel />
          </>
        )}
      </div>
    </main>
  );
}
