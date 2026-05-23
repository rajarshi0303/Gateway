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

async function ensureCreatorSynced(clerkUserId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();

  const { data: existing, error: lookupError } = await supabase
    .from("users")
    .select("clerk_user_id")
    .eq("clerk_user_id", clerkUserId)
    .maybeSingle();

  if (lookupError) {
    console.error("[syncOrganization] Creator lookup failed", lookupError);
    return false;
  }
  if (existing) return true;

  const client = await clerkClient();
  const user = await client.users.getUser(clerkUserId);
  const primaryEmail = user.emailAddresses.find(
    (e) => e.id === user.primaryEmailAddressId,
  )?.emailAddress;

  if (!primaryEmail) {
    console.error(
      "[syncOrganization] Creator has no primary email",
      clerkUserId,
    );
    return false;
  }

  const { error } = await supabase.from("users").upsert(
    {
      clerk_user_id: user.id,
      email: primaryEmail,
      first_name: user.firstName,
      last_name: user.lastName,
      image_url: user.imageUrl,
      username: user.username,
    },
    { onConflict: "clerk_user_id" },
  );

  if (error) {
    console.error("[syncOrganization] Creator upsert failed", error);
    return false;
  }
  return true;
}

export async function syncOrganization(): Promise<SyncedMembership | null> {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) return null;

  const client = await clerkClient();
  const org = await client.organizations.getOrganization({
    organizationId: orgId,
  });

  const supabase = getSupabaseAdmin();

  const { data: existing, error: lookupError } = await supabase
    .from("organizations")
    .select("clerk_org_id")
    .eq("clerk_org_id", org.id)
    .maybeSingle();

  if (lookupError) {
    console.error("[syncOrganization] Org lookup failed", lookupError);
    return null;
  }

  if (!existing) {
    const creatorId = org.createdBy ?? userId;

    if (creatorId !== userId) {
      const creatorOk = await ensureCreatorSynced(creatorId);
      if (!creatorOk) return null;
    }

    const { error: insertError } = await supabase
      .from("organizations")
      .insert({
        clerk_org_id: org.id,
        name: org.name,
        slug: org.slug,
        image_url: org.imageUrl,
        created_by: creatorId,
      });

    if (insertError && insertError.code !== "23505") {
      console.error("[syncOrganization] Org insert failed", insertError);
      return null;
    }

    if (insertError?.code === "23505") {
      const { error: updateError } = await supabase
        .from("organizations")
        .update({
          name: org.name,
          slug: org.slug,
          image_url: org.imageUrl,
        })
        .eq("clerk_org_id", org.id);

      if (updateError) {
        console.error(
          "[syncOrganization] Org update (post-race) failed",
          updateError,
        );
        return null;
      }
    }
  } else {
    const { error: updateError } = await supabase
      .from("organizations")
      .update({
        name: org.name,
        slug: org.slug,
        image_url: org.imageUrl,
      })
      .eq("clerk_org_id", org.id);

    if (updateError) {
      console.error("[syncOrganization] Org update failed", updateError);
      return null;
    }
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
      "[syncOrganization] Membership upsert failed",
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
