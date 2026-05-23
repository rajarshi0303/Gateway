import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";
import type { CurrentOrg, Membership, Organization } from "./types";

export async function getCurrentOrg(userId: string): Promise<CurrentOrg | null> {
  const supabase = createClient(await cookies());

  const { data, error } = await supabase
    .from("organization_members")
    .select("id, organization_id, user_id, role, created_at, organizations(*)")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data || !data.organizations) return null;

  const { organizations, ...membership } = data as unknown as Membership & {
    organizations: Organization;
  };

  return { organization: organizations, membership };
}
