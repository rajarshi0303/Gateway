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
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
      {/* ── Page header ── */}
      <header className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-7 shadow-sm">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/5 blur-3xl dark:bg-amber-400/8" />
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-subtle text-brand-strong">
              <Code className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  API keys
                </h1>
                {rows.length > 0 ? (
                  <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {rows.length} active
                  </span>
                ) : null}
              </div>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Use these keys to call the gateway from your own apps. Keys are
                shown only once at creation &mdash; store them somewhere safe.
              </p>
            </div>
          </div>
          <CreateKeyDialog />
        </div>
      </header>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <ApiKeysTable rows={rows} />
      )}
    </main>
  );
}
