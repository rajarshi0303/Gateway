"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { backend, BackendError } from "@/lib/backend/client";
import {
  createRoutingRuleSchema,
  deleteRoutingRuleSchema,
  type CreateRoutingRuleInput,
} from "@/lib/validations/routing-rules";
import type {
  CreateRoutingRuleResult,
  DeleteRoutingRuleResult,
} from "./action-state";

// Intelligent routing rules are org-wide configuration (like provider keys / API keys), so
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

export async function createRoutingRule(
  input: CreateRoutingRuleInput,
): Promise<CreateRoutingRuleResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = createRoutingRuleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input.",
    };
  }

  try {
    await backend.post("/routing-rules", parsed.data);
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/routing-rules");
  return { ok: true };
}

export async function deleteRoutingRule(
  id: string,
): Promise<DeleteRoutingRuleResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = deleteRoutingRuleSchema.safeParse({ id });
  if (!parsed.success) return { ok: false, error: "Invalid id." };

  try {
    await backend.delete(`/routing-rules/${parsed.data.id}`);
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/routing-rules");
  return { ok: true };
}
