"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { backend, BackendError } from "@/lib/backend/client";
import {
  deleteProviderKeySchema,
  saveProviderKeySchema,
  type ProviderName,
} from "@/lib/validations/provider-keys";
import type { ActionState } from "./action-state";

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

export async function saveProviderKey(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = saveProviderKeySchema.safeParse({
    provider: formData.get("provider"),
    apiKey: formData.get("apiKey"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    await backend.post("/provider-keys", parsed.data);
  } catch (err) {
    return { error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/provider-keys");
  return { success: "Provider key saved." };
}

export async function removeProviderKey(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = deleteProviderKeySchema.safeParse({
    provider: formData.get("provider"),
  });
  if (!parsed.success) return { error: "Invalid provider." };

  try {
    await backend.delete(`/provider-keys/${parsed.data.provider}`);
  } catch (err) {
    return { error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/provider-keys");
  return { success: "Provider key removed." };
}

type TestProviderKeyResponse = {
  data?: {
    ok: boolean;
    provider: string;
    model_count: number;
    latency_ms: number;
  };
};

export async function testProviderKey(
  provider: ProviderName,
): Promise<
  | { ok: true; modelCount: number; latencyMs: number }
  | { ok: false; error: string }
> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = deleteProviderKeySchema.safeParse({ provider });
  if (!parsed.success) return { ok: false, error: "Invalid provider." };

  try {
    const res = (await backend.post(
      `/provider-keys/${parsed.data.provider}/test`,
      {},
    )) as TestProviderKeyResponse;

    const data = res.data;
    if (!data?.ok) {
      return { ok: false, error: "Connection test failed." };
    }

    return {
      ok: true,
      modelCount: data.model_count,
      latencyMs: data.latency_ms,
    };
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }
}
