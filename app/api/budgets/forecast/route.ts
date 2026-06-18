import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Latest cost-forecast snapshot for the Cost Governance page. Reads the most
// recent cost_forecasts row directly (service-role), mirroring the billing-history
// read path. Written daily by the backend forecast sweep; this route never
// computes — it only returns the persisted snapshot.
//
// Cost Governance is admin-only, so this requires org:admin (the dashboard
// middleware doesn't cover /api/* routes).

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
    .from("cost_forecasts")
    .select(
      "snapshot_date, period_start, spend_to_date, projected_eom_runrate, projected_eom_trend, projected_eom_chosen, daily_avg, method, confidence, monthly_limit_usd, projected_pct_of_budget, projected_overage_usd, forecast_cross_dates, breakdown",
    )
    .eq("clerk_org_id", orgId)
    .order("snapshot_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("[GET /api/budgets/forecast] Supabase query failed", error);
    return NextResponse.json(
      { error: "Failed to load forecast." },
      { status: 500 },
    );
  }

  // Numeric coercion happens client-side via forecastSnapshotSchema; jsonb columns
  // arrive already parsed. Return the row as-is (null when no snapshot exists yet).
  return NextResponse.json({ data: data ?? null });
}
