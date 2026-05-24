"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { backend, BackendError } from "@/lib/backend/client";
import {
  createApiKeySchema,
  revokeApiKeySchema,
} from "@/lib/validations/api-keys";
import type { CreateApiKeyResult, RevokeApiKeyResult } from "./action-state";

async function requireAdminAuth(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) return { ok: false, error: "Not authenticated." };
  if (orgRole !== "org:admin") return { ok: false, error: "Not authorized." };
  return { ok: true };
}

function mapBackendError(err: unknown): string {
  if (err instanceof BackendError) return err.message;
  if (err instanceof Error) return err.message;
  return "Something went wrong. Please try again.";
}

type BackendCreateResponse = {
  data: {
    id: string;
    name: string;
    key: string;
    key_prefix: string;
    last4: string;
    created_at: string;
    last_used_at: string | null;
  };
};

export async function createApiKey(formData: FormData): Promise<CreateApiKeyResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = createApiKeySchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  let res: BackendCreateResponse;
  try {
    res = (await backend.post("/api-keys", parsed.data)) as BackendCreateResponse;
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/api-keys");
  return {
    ok: true,
    key: {
      id: res.data.id,
      name: res.data.name,
      key: res.data.key,
      key_prefix: res.data.key_prefix,
      last4: res.data.last4,
      created_at: res.data.created_at,
    },
  };
}

export async function revokeApiKey(id: string): Promise<RevokeApiKeyResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = revokeApiKeySchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid id." };

  try {
    await backend.delete(`/api-keys/${parsed.data.id}`);
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/api-keys");
  return { ok: true };
}
