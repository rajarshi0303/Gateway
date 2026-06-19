import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Code } from "lucide-react";
import { backend, BackendError } from "@/lib/backend/client";
import { CreateKeyDialog } from "./create-key-dialog";
import { ApiKeysTable, type ApiKeyRow } from "./api-keys-table";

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

  return (
    <main className="flex w-full flex-1 flex-col">
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
              <Code className="size-5 text-brand-strong" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                API keys
              </h1>
              <p className="text-xs text-muted-foreground">
                Issue gateway credentials · {rows.length > 0 ? `${rows.length} active` : "none yet"}
              </p>
            </div>
          </div>
          <CreateKeyDialog />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-6 sm:px-8">
        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <ApiKeysTable rows={rows} />
        )}
      </div>
    </main>
  );
}
