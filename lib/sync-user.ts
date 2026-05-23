import "server-only";

import { currentUser } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "./supabase/admin";

export type SyncedUser = {
  clerk_user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  image_url: string | null;
  username: string | null;
  role: string;
  created_at: string;
  updated_at: string;
};

export async function syncUser(): Promise<SyncedUser | null> {
  const user = await currentUser();
  if (!user) return null;

  const primaryEmail = user.emailAddresses.find(
    (e) => e.id === user.primaryEmailAddressId,
  )?.emailAddress;

  if (!primaryEmail) {
    console.error("[syncUser] No primary email for clerk user", user.id);
    return null;
  }

  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("users")
    .upsert(
      {
        clerk_user_id: user.id,
        email: primaryEmail,
        first_name: user.firstName,
        last_name: user.lastName,
        image_url: user.imageUrl,
        username: user.username,
      },
      { onConflict: "clerk_user_id" },
    )
    .select()
    .single();

  if (error) {
    console.error("[syncUser] Supabase upsert failed", error);
    return null;
  }

  return data as SyncedUser;
}
