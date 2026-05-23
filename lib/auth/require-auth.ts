import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { getUser } from "./get-user";

export async function requireAuth(): Promise<User> {
  const user = await getUser();
  if (!user) redirect("/sign-in");
  return user;
}
