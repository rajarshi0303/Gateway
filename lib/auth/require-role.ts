import { forbidden } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { requireOrganization } from "./require-org";
import type { CurrentOrg, OrgRole } from "./types";

const RANK: Record<OrgRole, number> = { member: 0, admin: 1 };

export async function requireRole(
  role: OrgRole
): Promise<CurrentOrg & { user: User }> {
  const ctx = await requireOrganization();
  if (RANK[ctx.membership.role] < RANK[role]) forbidden();
  return ctx;
}
