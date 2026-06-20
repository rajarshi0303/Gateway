import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Billing history for the Cost Governance page. Reads budget_periods directly
// (service-role), mirroring the request-logs read path. Cost Governance is
// admin-only, so — unlike request-logs — this also requires org:admin (the
// dashboard middleware doesn't cover /api/* routes).
//
// Recorded spend per period; over_budget reflects the limit that was in force
// that month (the table doesn't store the historical limit), so no usage % is
// projected onto past periods.

const MAX_PERIODS = 10;

export async function GET() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (orgRole !== "org:admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("budget_periods")
    .select("period_start, spend_usd, over_budget")
    .eq("clerk_org_id", orgId)
    .order("period_start", { ascending: false })
    .limit(MAX_PERIODS);

  if (error) {
    console.error("[GET /api/budgets/periods] Supabase query failed", error);
    return NextResponse.json(
      { error: "Failed to load billing history." },
      { status: 500 },
    );
  }

  // Normalize numeric column (Supabase returns numeric as string).
  const rows = (data ?? []).map((r) => ({
    period_start: r.period_start as string,
    spend_usd: Number(r.spend_usd),
    over_budget: r.over_budget === true,
  }));

  return NextResponse.json({ data: rows });
}
