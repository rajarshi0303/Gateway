"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { backend, BackendError } from "@/lib/backend/client";
import {
  policyFormSchema,
  updatePolicySchema,
  type PolicyFormInput,
} from "@/lib/validations/routing-policies";
import type { SavePolicyResult, DeletePolicyResult } from "./action-state";

// Feature routing policies are org-wide configuration (like provider keys), so
// mutations are admin-only. The middleware gates the page; this re-check guards
// the action itself, which can be invoked directly.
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

export async function createRoutingPolicy(
  input: PolicyFormInput,
): Promise<SavePolicyResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = policyFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    await backend.post("/routing-policies", parsed.data);
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/routing-policies");
  return { ok: true };
}

export async function updateRoutingPolicy(
  id: string,
  input: PolicyFormInput,
): Promise<SavePolicyResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const idParsed = updatePolicySchema.safeParse({ id });
  if (!idParsed.success) return { ok: false, error: "Invalid id." };

  const parsed = policyFormSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  try {
    await backend.put(`/routing-policies/${idParsed.data.id}`, parsed.data);
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/routing-policies");
  return { ok: true };
}

export async function deleteRoutingPolicy(
  id: string,
): Promise<DeletePolicyResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = updatePolicySchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid id." };

  try {
    await backend.delete(`/routing-policies/${parsed.data.id}`);
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/routing-policies");
  return { ok: true };
}
