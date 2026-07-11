import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { backend, BackendError } from "@/lib/backend/client";
import { CreateKeyDialog } from "./create-key-dialog";
import { ApiKeysTable, type ApiKeyRow } from "./api-keys-table";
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

function headerBadge(rows: ApiKeyRow[]) {
  if (rows.length === 0) return { label: "No keys yet" };

  const usedRecently = rows.some((r) => {
    if (!r.lastUsedAt) return false;
    const t = new Date(r.lastUsedAt).getTime();
    return !Number.isNaN(t) && Date.now() - t <= 7 * 86_400_000;
  });

  return usedRecently
    ? { label: `${rows.length} active · live traffic`, variant: "live" as const }
    : { label: `${rows.length} active` };
}

export default async function ApiKeysPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { rows, error } = await fetchApiKeys();

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={KeyRound}
        title="API keys"
        description="Gateway credentials for authenticating requests from your applications"
        badge={headerBadge(rows)}
        actions={<CreateKeyDialog />}
      />

      <DashboardPageBody>
        <DashboardPageFrame width="wide">
          {error ? (
            <DashboardAlert>{error}</DashboardAlert>
          ) : (
            <>
              <ApiKeysTable rows={rows} />
              <ApiKeysSecurityPanel />
            </>
          )}
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
