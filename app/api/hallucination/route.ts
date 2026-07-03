import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { getSqlPool } from "@/lib/supabase/sql";

// Hallucination Detection evaluations for the org. Reads the async LLM-as-a-Judge
// verdict columns written to request_logs (backend migration 037). Only rows that
// were sampled and successfully judged are returned (hallucination_evaluated_at
// is not null). The org is taken from the verified Clerk session, never the client.
//
// `pg` (transaction pooler) is needed for the summary aggregate (avg + filtered
// counts), so the route runs on the Node runtime.
export const runtime = "nodejs";

const SELECT_COLUMNS = [
  "id",
  "started_at",
  "provider",
  "model",
  "hallucination_confidence",
  "hallucination_risk",
  "hallucination_explanation",
  "hallucination_evaluated_at",
].join(", ");

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 25;
const MAX_PAGE_SIZE = 100;

function clampInt(
  raw: string | null,
  fallback: number,
  min: number,
  max: number,
): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(Math.max(Math.trunc(n), min), max);
}

// Single aggregate over the org's evaluated rows: total, average confidence, and
// the low/medium/high risk breakdown. supabase-js can't express avg/filtered
// counts, so this uses the shared read-only pg pool (same layer as analytics).
const STATS_QUERY = `
  select
    count(*)::int                                              as evaluated,
    avg(hallucination_confidence)::float                       as avg_confidence,
    count(*) filter (where hallucination_risk = 'low')::int    as low,
    count(*) filter (where hallucination_risk = 'medium')::int as medium,
    count(*) filter (where hallucination_risk = 'high')::int   as high
  from public.request_logs
  where clerk_org_id = $1
    and hallucination_evaluated_at is not null
`;

export async function GET(request: Request) {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = clampInt(searchParams.get("page"), DEFAULT_PAGE, 1, Number.MAX_SAFE_INTEGER);
  const pageSize = clampInt(searchParams.get("pageSize"), DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  const offset = (page - 1) * pageSize;

  const supabase = getSupabaseAdmin();

  try {
    const [listResult, statsResult] = await Promise.all([
      supabase
        .from("request_logs")
        .select(SELECT_COLUMNS, { count: "exact" })
        .eq("clerk_org_id", orgId)
        // `not("col", "is", null)` is the supabase-js idiom for `IS NOT NULL`.
        .not("hallucination_evaluated_at", "is", null)
        .order("hallucination_evaluated_at", { ascending: false })
        // Tiebreaker for stable ordering when timestamps collide.
        .order("id", { ascending: false })
        .range(offset, offset + pageSize - 1),
      getSqlPool().query(STATS_QUERY, [orgId]),
    ]);

    if (listResult.error) {
      console.error("[GET /api/hallucination] Supabase query failed", listResult.error);
      return NextResponse.json(
        { error: "Failed to load hallucination evaluations." },
        { status: 500 },
      );
    }

    const total = listResult.count ?? 0;
    const totalPages = Math.max(Math.ceil(total / pageSize), 1);

    const s = statsResult.rows[0] ?? {};
    const stats = {
      evaluated: Number(s.evaluated ?? 0),
      avgConfidence: s.avg_confidence == null ? null : Number(s.avg_confidence),
      low: Number(s.low ?? 0),
      medium: Number(s.medium ?? 0),
      high: Number(s.high ?? 0),
    };

    return NextResponse.json({
      stats,
      data: listResult.data ?? [],
      total,
      page,
      pageSize,
      totalPages,
    });
  } catch (err) {
    console.error("[GET /api/hallucination] Query failed", err);
    return NextResponse.json(
      { error: "Failed to load hallucination evaluations." },
      { status: 500 },
    );
  }
}
