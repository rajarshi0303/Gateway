import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Columns selected explicitly — avoids over-fetching and keeps the response
// shape stable against future schema additions.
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
  "provider_status_code",
  "error_type",
  "rate_limit",
].join(", ");

// Columns the client may sort by. Whitelisted so an arbitrary `sort` param
// never reaches the query. Metadata-derived columns (env/feature) and
// free-text ids cannot be efficiently sorted server-side.
const SORTABLE = new Set([
  "started_at",   // covered by request_logs_org_started_idx
  "input_tokens",
  "output_tokens",
  "total_tokens",
  "cached_input_tokens",
  "reasoning_tokens",
  "cost_usd",
  "latency_ms",
]);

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

export async function GET(request: Request) {
  // Re-check auth at the data boundary. Both userId and orgId are required:
  // userId proves the session is valid; orgId scopes every query to one tenant.
  // The orgId is taken from the verified Clerk session — never from the client.
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);

  const page = clampInt(searchParams.get("page"), DEFAULT_PAGE, 1, Number.MAX_SAFE_INTEGER);
  const pageSize = clampInt(searchParams.get("pageSize"), DEFAULT_PAGE_SIZE, 1, MAX_PAGE_SIZE);
  const offset = (page - 1) * pageSize;

  // Sort: column must be whitelisted; direction must be asc or desc.
  // Unrecognised values fall back to the indexed default (newest first).
  const sortParam = searchParams.get("sort");
  const sortColumn = sortParam && SORTABLE.has(sortParam) ? sortParam : "started_at";
  const ascending = searchParams.get("dir") === "asc";

  const supabase = getSupabaseAdmin();
  const { data, error, count } = await supabase
    .from("request_logs")
    .select(SELECT_COLUMNS, { count: "exact" })
    .eq("clerk_org_id", orgId)
    // Primary sort: the requested column.
    .order(sortColumn, { ascending })
    // Tiebreaker: stable ordering when the sort column has duplicate values
    // (e.g. many rows sharing the same provider or status).
    .order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (error) {
    console.error("[GET /api/request-logs] Supabase query failed", error);
    return NextResponse.json(
      { error: "Failed to load request logs." },
      { status: 500 },
    );
  }

  const total = count ?? 0;
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);

  return NextResponse.json({
    data: data ?? [],
    total,
    page,
    pageSize,
    totalPages,
  });
}
