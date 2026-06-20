import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend, BackendError } from "@/lib/backend/client";
import { CreateKeyDialog } from "./create-key-dialog";
import { ApiKeysTable, type ApiKeyRow } from "./api-keys-table";
import {
  ApiKeysOverview,
  ApiKeysSetupBanner,
} from "./api-keys-overview";
import { ApiKeysQuickStart } from "./api-keys-quick-start";
import { ApiKeysSecurityPanel } from "./api-keys-security";

type BackendListResponse = {
  data: Array<{
    id: string;
    name: string;
    key_prefix: string;
    last4: string;
    created_at: string;
    last_used_at: string | null;
  }>;
};

async function fetchApiKeys(): Promise<{
  rows: ApiKeyRow[];
  error: string | null;
}> {
  try {
    const res = (await backend.get("/api-keys")) as BackendListResponse;
    const rows: ApiKeyRow[] = res.data.map((k) => ({
      id: k.id,
      name: k.name,
      keyPrefix: k.key_prefix,
      last4: k.last4,
      createdAt: k.created_at,
      lastUsedAt: k.last_used_at,
    }));
    return { rows, error: null };
  } catch (err) {
    const message =
      err instanceof BackendError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Failed to load API keys.";
    return { rows: [], error: message };
  }
}

export default async function ApiKeysPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { rows, error } = await fetchApiKeys();
  const hasKeys = rows.length > 0;
  const usedRecently = rows.some((r) => {
    if (!r.lastUsedAt) return false;
    const t = new Date(r.lastUsedAt).getTime();
    return !Number.isNaN(t) && Date.now() - t <= 7 * 86_400_000;
  });

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={KeyRound}
        title="API keys"
        description="Issue gateway credentials for apps, scripts, and CI pipelines"
        badge={
          hasKeys
            ? usedRecently
              ? { label: `${rows.length} active · live traffic`, variant: "live" }
              : { label: `${rows.length} active` }
            : { label: "No keys yet" }
        }
        actions={<CreateKeyDialog />}
      />

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
        {error ? (
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <>
            {!hasKeys ? <ApiKeysSetupBanner /> : <ApiKeysOverview rows={rows} />}

            <section className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5 px-1">
                <KeyRound className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold tracking-tight text-foreground">
                  Your keys
                </h2>
                {hasKeys ? (
                  <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {rows.length}
                  </span>
                ) : null}
              </div>
              <ApiKeysTable rows={rows} />
            </section>

            <ApiKeysQuickStart />
            <ApiKeysSecurityPanel />
          </>
        )}
      </div>
    </main>
  );
}
