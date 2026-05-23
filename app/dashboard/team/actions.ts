"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import {
  inviteUserSchema,
  removeMemberSchema,
  revokeInvitationSchema,
  updateMemberRoleSchema,
  type TeamRole,
} from "@/lib/validations/team";
import type { ActionState } from "./action-state";

function toClerkRole(role: TeamRole): "org:admin" | "org:member" {
  return role === "admin" ? "org:admin" : "org:member";
}

async function requireAdminAuth(): Promise<
  | { ok: true; userId: string; orgId: string }
  | { ok: false; error: string }
> {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return { ok: false, error: "Not authenticated." };
  }
  if (orgRole !== "org:admin") {
    return { ok: false, error: "Not authorized." };
  }
  return { ok: true, userId, orgId };
}

async function countAdmins(orgId: string): Promise<number> {
  const client = await clerkClient();
  const list = await client.organizations.getOrganizationMembershipList({
    organizationId: orgId,
    role: ["org:admin"],
    limit: 500,
  });
  return list.totalCount;
}

async function getMemberRole(
  orgId: string,
  targetUserId: string,
): Promise<string | null> {
  const client = await clerkClient();
  const list = await client.organizations.getOrganizationMembershipList({
    organizationId: orgId,
    userId: [targetUserId],
    limit: 1,
  });
  return list.data[0]?.role ?? null;
}

function mapClerkError(err: unknown): string {
  const fallback = "Something went wrong. Please try again.";
  if (typeof err !== "object" || err === null) return fallback;

  const errors = (err as { errors?: Array<{ code?: string; message?: string }> })
    .errors;
  const first = errors?.[0];
  const code = first?.code ?? "";
  const message = first?.message ?? "";

  if (code === "duplicate_record" || /already a member/i.test(message)) {
    return "This user is already a member of this organization.";
  }
  if (
    code === "organization_invitation_already_exists" ||
    /pending invitation/i.test(message) ||
    /already invited/i.test(message)
  ) {
    return "An invitation for this email is already pending.";
  }
  if (message) return message;
  return fallback;
}

async function getOrigin(): Promise<string> {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (envUrl) return envUrl.replace(/\/$/, "");
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  if (host) return `${proto}://${host}`;
  return "";
}

export async function inviteUser(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = inviteUserSchema.safeParse({
    email: formData.get("email"),
    role: formData.get("role"),
  });
  if (!parsed.success) {
    return { error: "Enter a valid email and role." };
  }

  const email = parsed.data.email.toLowerCase();
  const origin = await getOrigin();
  const redirectUrl = origin ? `${origin}/invite/accept` : "/invite/accept";

  try {
    const client = await clerkClient();
    await client.organizations.createOrganizationInvitation({
      organizationId: guard.orgId,
      emailAddress: email,
      role: toClerkRole(parsed.data.role),
      inviterUserId: guard.userId,
      redirectUrl,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  revalidatePath("/dashboard/team");
  return { success: `Invitation sent to ${email}.` };
}

export async function revokeInvite(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = revokeInvitationSchema.safeParse({
    invitationId: formData.get("invitationId"),
  });
  if (!parsed.success) return { error: "Invalid invitation." };

  try {
    const client = await clerkClient();
    await client.organizations.revokeOrganizationInvitation({
      organizationId: guard.orgId,
      invitationId: parsed.data.invitationId,
      requestingUserId: guard.userId,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  revalidatePath("/dashboard/team");
  return { success: "Invitation revoked." };
}

export async function updateMemberRole(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = updateMemberRoleSchema.safeParse({
    targetUserId: formData.get("targetUserId"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: "Invalid role change." };

  const nextRole = toClerkRole(parsed.data.role);

  if (nextRole === "org:member") {
    const currentRole = await getMemberRole(
      guard.orgId,
      parsed.data.targetUserId,
    );
    if (currentRole === "org:admin") {
      const admins = await countAdmins(guard.orgId);
      if (admins <= 1) {
        return {
          error:
            "You can't demote the last admin. Promote another member first.",
        };
      }
    }
  }

  try {
    const client = await clerkClient();
    await client.organizations.updateOrganizationMembership({
      organizationId: guard.orgId,
      userId: parsed.data.targetUserId,
      role: nextRole,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  revalidatePath("/dashboard/team");
  return { success: "Role updated." };
}

export async function removeMember(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireAdminAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = removeMemberSchema.safeParse({
    targetUserId: formData.get("targetUserId"),
  });
  if (!parsed.success) return { error: "Invalid member." };

  const currentRole = await getMemberRole(
    guard.orgId,
    parsed.data.targetUserId,
  );
  if (currentRole === "org:admin") {
    const admins = await countAdmins(guard.orgId);
    if (admins <= 1) {
      return {
        error:
          "You can't remove the last admin. Promote another member first.",
      };
    }
  }

  try {
    const client = await clerkClient();
    await client.organizations.deleteOrganizationMembership({
      organizationId: guard.orgId,
      userId: parsed.data.targetUserId,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  revalidatePath("/dashboard/team");
  return { success: "Member removed." };
}
