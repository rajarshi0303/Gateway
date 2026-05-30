import "server-only";

import { getSupabaseAdmin } from "./supabase/admin";

// Organization-level gateway settings live on the `organizations` table (the
// same table this app already mirrors from Clerk in lib/sync-organization.ts).
// The gateway backend READS `log_payloads` from here (with a short TTL cache),
// so this app is free to own the read/write surface for it.

/**
 * Whether the org has enabled full request/response payload logging on the
 * gateway. Defaults to false (the column default) for orgs with no row.
 */
export async function getOrgLogPayloads(orgId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("organizations")
    .select("log_payloads")
    .eq("clerk_org_id", orgId)
    .maybeSingle();

  if (error) throw error;
  return data?.log_payloads === true;
}

/**
 * Set the org's payload-logging flag. Returns the persisted value. Throws if
 * the organization row does not exist (update affected no rows) so callers
 * surface a real failure instead of a silent no-op.
 */
export async function setOrgLogPayloads(
  orgId: string,
  enabled: boolean,
): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("organizations")
    .update({ log_payloads: enabled })
    .eq("clerk_org_id", orgId)
    .select("log_payloads")
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error("Organization not found.");
  return data.log_payloads === true;
}
