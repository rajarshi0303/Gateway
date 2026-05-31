import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Preset date ranges. The bucket granularity scales with the window so the
// time series stays small (≤24 hourly points for 24h, ≤90 daily points for
// 90d) regardless of how many rows are aggregated. 'hour'/'day' are the only
// values ever passed to date_trunc in the analytics_overview RPC.
const RANGES = {
  "24h": { ms: 24 * 60 * 60 * 1000, bucket: "hour" },
  "7d": { ms: 7 * 24 * 60 * 60 * 1000, bucket: "day" },
  "30d": { ms: 30 * 24 * 60 * 60 * 1000, bucket: "day" },
  "90d": { ms: 90 * 24 * 60 * 60 * 1000, bucket: "day" },
} as const;

type RangeKey = keyof typeof RANGES;
const DEFAULT_RANGE: RangeKey = "7d";

function parseRange(raw: string | null): RangeKey {
  return raw && raw in RANGES ? (raw as RangeKey) : DEFAULT_RANGE;
}

export async function GET(request: Request) {
  // Re-check auth at the data boundary: only signed-in users with an active
  // org may read analytics, and the org is taken from the verified session —
  // never from the client — then passed straight into the RPC's row filter.
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const range = parseRange(searchParams.get("range"));
  const { ms, bucket } = RANGES[range];

  const to = new Date();
  const from = new Date(to.getTime() - ms);

  // Optional metadata filters — absent params stay null (no filter). The RPC
  // applies each to every metric so the whole dashboard re-scopes to the slice.
  const filter = (key: string) => searchParams.get(key) || null;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.rpc("analytics_overview", {
    p_org_id: orgId,
    p_from: from.toISOString(),
    p_to: to.toISOString(),
    p_bucket: bucket,
    p_provider: filter("provider"),
    p_model: filter("model"),
    p_env: filter("env"),
    p_feature: filter("feature"),
  });

  if (error) {
    console.error("[GET /api/analytics] Supabase RPC failed", error);
    return NextResponse.json(
      { error: "Failed to load analytics." },
      { status: 500 },
    );
  }

  return NextResponse.json(data);
}
