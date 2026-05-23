import "server-only";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "./supabase/admin";

export type OrgRole = "admin" | "member";

export type SyncedMembership = {
  clerk_org_id: string;
  clerk_user_id: string;
  role: OrgRole;
  org_name: string;
  org_slug: string | null;
};

function mapClerkRole(clerkRole: string | null | undefined): OrgRole {
  return clerkRole === "org:admin" ? "admin" : "member";
}

export async function syncOrganization(): Promise<SyncedMembership | null> {
  const { userId, orgId, orgRole } = await auth();

  if (!userId || !orgId) return null;

  const client = await clerkClient();
  const org = await client.organizations.getOrganization({
    organizationId: orgId,
  });

  const supabase = getSupabaseAdmin();

  const { error: orgError } = await supabase
    .from("organizations")
    .upsert(
      {
        clerk_org_id: org.id,
        name: org.name,
        slug: org.slug,
        image_url: org.imageUrl,
        created_by: org.createdBy ?? userId,
      },
      { onConflict: "clerk_org_id" },
    );

  if (orgError) {
    console.error("[syncOrganization] Supabase org upsert failed", orgError);
    return null;
  }

  const role = mapClerkRole(orgRole);

  const { error: memberError } = await supabase
    .from("organization_members")
    .upsert(
      {
        clerk_org_id: orgId,
        clerk_user_id: userId,
        role,
      },
      { onConflict: "clerk_org_id,clerk_user_id" },
    );

  if (memberError) {
    console.error(
      "[syncOrganization] Supabase membership upsert failed",
      memberError,
    );
    return null;
  }

  return {
    clerk_org_id: org.id,
    clerk_user_id: userId,
    role,
    org_name: org.name,
    org_slug: org.slug,
  };
}
