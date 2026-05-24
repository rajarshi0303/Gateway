import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { backend, BackendError } from "@/lib/backend/client";
import type { ProviderName } from "@/lib/validations/provider-keys";
import { AddKeyDialog } from "./add-key-form";
import {
  ProviderKeysTable,
  type ProviderKeyRow,
} from "./provider-keys-table";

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
  const existingProviders = new Set(rows.map((r) => r.provider));

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-8 py-12">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Provider keys
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Bring your own API keys. Keys are encrypted at rest and used only
            to make requests on your organization&apos;s behalf.
          </p>
        </div>
        <AddKeyDialog existingProviders={Array.from(existingProviders)} />
      </div>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      ) : (
        <ProviderKeysTable rows={rows} />
      )}
    </main>
  );
}
