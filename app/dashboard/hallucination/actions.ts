"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { backend, BackendError } from "@/lib/backend/client";
import {
  hallucinationSettingsSchema,
  type HallucinationSettings,
} from "@/lib/validations/hallucination";
import type { SaveHallucinationResult } from "./action-state";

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

export async function saveHallucination(
  input: HallucinationSettings,
): Promise<SaveHallucinationResult> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { ok: false, error: guard.error };

  const parsed = hallucinationSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error:
        parsed.error.issues[0]?.message ?? "Invalid hallucination settings.",
    };
  }

  try {
    await backend.put("/hallucination", parsed.data);
  } catch (err) {
    return { ok: false, error: mapBackendError(err) };
  }

  revalidatePath("/dashboard/hallucination");
  return { ok: true };
}
