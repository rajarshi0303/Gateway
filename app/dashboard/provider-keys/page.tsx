import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { backend, BackendError } from "@/lib/backend/client";
import type { ProviderName } from "@/lib/validations/provider-keys";
import {
  ProviderKeysCards,
  type ProviderKeyRow,
} from "./provider-keys-cards";

// Order the provider cards are rendered in.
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

  const { rows, error } = await fetchProviderKeys();
  const byProvider = new Map(rows.map((r) => [r.provider, r]));
  const providers = PROVIDER_ORDER.map((provider) => ({
    provider,
    row: byProvider.get(provider) ?? null,
  }));
  const connectedCount = rows.length;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
      {/* ── Page header ── */}
      <header className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-7 shadow-sm">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/5 blur-3xl dark:bg-amber-400/8" />
        <div className="relative flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-subtle text-brand-strong">
            <KeyRound className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Provider keys
              </h1>
              <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {connectedCount} of {PROVIDER_ORDER.length} connected
              </span>
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Bring your own API keys. Keys are encrypted at rest and used only
              to make requests on your organization&apos;s behalf.
            </p>
          </div>
        </div>
      </header>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <>
          <ProviderKeysCards providers={providers} />

          {/* ── Security reassurance ── */}
          <div className="flex items-start gap-3 rounded-lg border border-border/60 bg-muted/30 px-4 py-3">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Keys are encrypted with AES-256-GCM before they touch the database
              and decrypted only in memory to sign upstream requests. We store a
              masked preview — the first three and last four characters — and
              the full key is never shown again after saving.
            </p>
          </div>
        </>
      )}
    </main>
  );
}
