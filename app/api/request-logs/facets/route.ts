import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSqlPool } from "@/lib/supabase/sql";

// Uses a direct Postgres connection (pg pool) because PostgREST can't express
// SELECT DISTINCT on a jsonb text extraction without an RPC function.
export const runtime = "nodejs";

export async function GET() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { rows } = await getSqlPool().query<{ env: string }>(
      `SELECT DISTINCT nullif(trim(metadata->>'env'), '') AS env
       FROM public.request_logs
       WHERE clerk_org_id = $1
         AND nullif(trim(metadata->>'env'), '') IS NOT NULL
       ORDER BY env`,
      [orgId],
    );

    return NextResponse.json({ envs: rows.map((r) => r.env) });
  } catch (error) {
    console.error("[GET /api/request-logs/facets] query failed", error);
    return NextResponse.json(
      { error: "Failed to load filter options." },
      { status: 500 },
    );
  }
}
