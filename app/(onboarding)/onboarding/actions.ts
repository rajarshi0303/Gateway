"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { requireAuth } from "@/lib/auth/require-auth";
import { createOrganizationSchema } from "@/lib/validations/organization";

export type OnboardingActionState = { error: string } | undefined;

export async function createOrganization(
  _prev: OnboardingActionState,
  formData: FormData
): Promise<OnboardingActionState> {
  await requireAuth();

  const parsed = createOrganizationSchema.safeParse({
    name: formData.get("name"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = createClient(await cookies());
  const { error } = await supabase.rpc("create_organization", {
    p_name: parsed.data.name,
  });

  if (error) {
    const raw = error.message.toLowerCase();
    if (raw.includes("already belongs")) {
      return { error: "You already belong to an organization." };
    }
    if (raw.includes("3-50 characters")) {
      return { error: "Organization name must be 3 to 50 characters." };
    }
    if (raw.includes("not authenticated")) {
      return { error: "Your session expired. Please sign in again." };
    }
    return { error: "Could not create organization. Please try again." };
  }

  revalidatePath("/", "layout");
  redirect("/dashboard");
}
