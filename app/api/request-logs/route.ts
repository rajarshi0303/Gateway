import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Request history can grow without bound, so we never return the whole table.
// The client asks for a page; we clamp the size and order newest-first using
// the request_logs_org_started_idx (clerk_org_id, started_at desc) index.
const DEFAULT_LIMIT = 50;
const MAX_LIMIT = 200;

// Columns selected explicitly — avoids over-fetching and keeps the response
// shape stable against future schema additions.
//   started_at — when the gateway began handling the request
//   latency_ms — AI/upstream processing time
const SELECT_COLUMNS = [
  "id",
  "started_at",
  "provider",
  "model",
  "status",
  "input_tokens",
  "output_tokens",
  "total_tokens",
  "cached_input_tokens",
  "reasoning_tokens",
  "cost_usd",
  "latency_ms",
  "provider_request_id",
  "metadata",
  "error_message",
  // Rate-limit intelligence (migration 015): upstream HTTP status, normalized
  // failure classification, and the normalized rate-limit header snapshot.
  "provider_status_code",
  "error_type",
  "rate_limit",
].join(", ");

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

export async function GET(request: Request) {
  // Re-check auth at the data boundary: only signed-in users with an active
  // org may read logs, and they only ever see their own org's rows.
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = clampInt(searchParams.get("limit"), DEFAULT_LIMIT, 1, MAX_LIMIT);
  const offset = clampInt(searchParams.get("offset"), 0, 0, Number.MAX_SAFE_INTEGER);

  const supabase = getSupabaseAdmin();
  const { data, error, count } = await supabase
    .from("request_logs")
    .select(SELECT_COLUMNS, { count: "exact" })
    .eq("clerk_org_id", orgId)
    .order("started_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error("[GET /api/request-logs] Supabase query failed", error);
    return NextResponse.json(
      { error: "Failed to load request logs." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    data: data ?? [],
    total: count ?? 0,
    limit,
    offset,
  });
}
