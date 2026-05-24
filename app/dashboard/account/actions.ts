"use server";

import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { syncUser } from "@/lib/sync-user";
import {
  changePasswordSchema,
  deleteAccountSchema,
  emailIdSchema,
  setPasswordSchema,
  updateProfileSchema,
} from "@/lib/validations/account";
import type { ActionState } from "./action-state";

async function requireUserAuth(): Promise<
  { ok: true; userId: string; orgId: string } | { ok: false; error: string }
> {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return { ok: false, error: "Not authenticated." };
  }
  return { ok: true, userId, orgId };
}

function mapClerkError(err: unknown): string {
  const fallback = "Something went wrong. Please try again.";
  if (typeof err !== "object" || err === null) return fallback;

  const errors = (err as { errors?: Array<{ code?: string; message?: string }> })
    .errors;
  const first = errors?.[0];
  const code = first?.code ?? "";
  const message = first?.message ?? "";

  if (code === "form_password_incorrect") {
    return "Current password is incorrect.";
  }
  if (code === "form_password_pwned") {
    return "This password has been found in a data breach. Choose a different one.";
  }
  if (code === "form_password_validation_failed" || code === "form_password_size_in_bytes_exceeded") {
    return message || "Password doesn't meet requirements.";
  }
  if (code === "form_identifier_exists" || /already taken/i.test(message)) {
    return "That username is already taken.";
  }
  if (code === "form_username_invalid_character" || code === "form_username_invalid_length") {
    return message || "Invalid username.";
  }
  if (message) return message;
  return fallback;
}

export async function updateProfile(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireUserAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = updateProfileSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    username: formData.get("username"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid profile values." };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUser(guard.userId, {
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      username: parsed.data.username,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  await syncUser();
  revalidatePath("/dashboard/account");
  return { success: "Profile updated." };
}

export async function updateProfileImage(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireUserAuth();
  if (!guard.ok) return { error: guard.error };

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose an image to upload." };
  }
  if (!file.type.startsWith("image/")) {
    return { error: "File must be an image." };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { error: "Image must be 10 MB or smaller." };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUserProfileImage(guard.userId, { file });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  await syncUser();
  revalidatePath("/dashboard/account");
  revalidatePath("/dashboard");
  return { success: "Profile image updated." };
}

export async function removeEmail(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireUserAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = emailIdSchema.safeParse({
    emailAddressId: formData.get("emailAddressId"),
  });
  if (!parsed.success) return { error: "Invalid email." };

  const user = await currentUser();
  if (!user) return { error: "Not authenticated." };

  if (user.primaryEmailAddressId === parsed.data.emailAddressId) {
    return { error: "You can't remove your primary email address." };
  }
  if (user.emailAddresses.length <= 1) {
    return { error: "You can't remove your only email address." };
  }
  const owned = user.emailAddresses.some(
    (e) => e.id === parsed.data.emailAddressId,
  );
  if (!owned) {
    return { error: "Email address not found on this account." };
  }

  try {
    const client = await clerkClient();
    await client.emailAddresses.deleteEmailAddress(parsed.data.emailAddressId);
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  await syncUser();
  revalidatePath("/dashboard/account");
  return { success: "Email removed." };
}

export async function changePassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireUserAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password." };
  }

  try {
    const client = await clerkClient();
    await client.users.verifyPassword({
      userId: guard.userId,
      password: parsed.data.currentPassword,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUser(guard.userId, {
      password: parsed.data.newPassword,
      signOutOfOtherSessions: true,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  revalidatePath("/dashboard/account");
  return { success: "Password updated. Other sessions have been signed out." };
}

export async function setPassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireUserAuth();
  if (!guard.ok) return { error: guard.error };

  const user = await currentUser();
  if (!user) return { error: "Not authenticated." };
  if (user.passwordEnabled) {
    return { error: "You already have a password. Use 'Change password' instead." };
  }

  const parsed = setPasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password." };
  }

  try {
    const client = await clerkClient();
    await client.users.updateUser(guard.userId, {
      password: parsed.data.newPassword,
      signOutOfOtherSessions: true,
    });
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  revalidatePath("/dashboard/account");
  return { success: "Password set. You can now sign in with email and password." };
}

export async function deleteAccount(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const guard = await requireUserAuth();
  if (!guard.ok) return { error: guard.error };

  const parsed = deleteAccountSchema.safeParse({
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) return { error: "Type the confirmation text to continue." };

  const user = await currentUser();
  if (!user) return { error: "Not authenticated." };

  const primaryEmail = user.emailAddresses.find(
    (e) => e.id === user.primaryEmailAddressId,
  )?.emailAddress;
  const expected = user.username ?? primaryEmail ?? "";
  if (!expected || parsed.data.confirm.trim() !== expected) {
    return {
      error: `Type "${expected}" exactly to confirm account deletion.`,
    };
  }

  const supabase = getSupabaseAdmin();
  const { data: ownedOrgs, error: orgsError } = await supabase
    .from("organizations")
    .select("clerk_org_id, name")
    .eq("created_by", guard.userId);

  if (orgsError) {
    return { error: "Couldn't verify your organizations. Please try again." };
  }
  if (ownedOrgs && ownedOrgs.length > 0) {
    const names = ownedOrgs.map((o) => o.name).join(", ");
    return {
      error: `Transfer or delete the organizations you own first: ${names}.`,
    };
  }

  try {
    const client = await clerkClient();
    await client.users.deleteUser(guard.userId);
  } catch (err) {
    return { error: mapClerkError(err) };
  }

  const { error: deleteError } = await supabase
    .from("users")
    .delete()
    .eq("clerk_user_id", guard.userId);

  if (deleteError) {
    console.error("[deleteAccount] Supabase users delete failed", deleteError);
  }

  return { success: "Account deleted.", redirectTo: "/" };
}
