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
    <main className="flex w-full flex-1 flex-col">
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
            <KeyRound className="size-5 text-brand-strong" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Provider keys
            </h1>
            <p className="text-xs text-muted-foreground">
              Bring your own LLM credentials · {connectedCount} of {PROVIDER_ORDER.length} connected
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-6 sm:px-8">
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
      </div>
    </main>
  );
}
