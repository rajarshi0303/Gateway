import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;

async function countViolations(
  orgId: string,
  filters: { from?: string; action?: string } = {},
): Promise<number> {
  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("guardrail_violations")
    .select("*", { count: "exact", head: true })
    .eq("clerk_org_id", orgId);

  if (filters.from) query = query.gte("created_at", filters.from);
  if (filters.action) query = query.eq("action", filters.action);

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export async function GET() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (orgRole !== "org:admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  try {
    const now = Date.now();
    const dayAgo = new Date(now - DAY_MS).toISOString();
    const weekAgo = new Date(now - WEEK_MS).toISOString();

    const [total, today, week, blocked] = await Promise.all([
      countViolations(orgId),
      countViolations(orgId, { from: dayAgo }),
      countViolations(orgId, { from: weekAgo }),
      countViolations(orgId, { action: "block" }),
    ]);

    return NextResponse.json({ data: { total, today, week, blocked } });
  } catch (error) {
    console.error("[GET /api/guardrails/violations/stats] query failed", error);
    return NextResponse.json(
      { error: "Failed to load guardrail violation stats." },
      { status: 500 },
    );
  }
}
