import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { requireAuth } from "./require-auth";
import { getCurrentOrg } from "./get-org";
import type { CurrentOrg } from "./types";

export async function requireOrganization(): Promise<CurrentOrg & { user: User }> {
  const user = await requireAuth();
  const current = await getCurrentOrg(user.id);
  if (!current) redirect("/onboarding/create-organization");
  return { user, ...current };
}
