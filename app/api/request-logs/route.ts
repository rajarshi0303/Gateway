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
  "retry_count",
  "retry_events",
  // Intelligent-routing decision (backend migration 020). Null on non-"auto"
  // requests. The resolved provider/model are the existing provider/model cols.
  "requested_model",
  "routing_goal",
  "routing_reason",
  // Response Score (backend migration 040). Per-response 0–100 quality score,
  // HIGH = better; null on errored/blocked/unscored rows. The breakdown carries
  // component sub-scores, weights, coverage, and a version.
  "response_score",
  "response_score_breakdown",
  "response_scored_at",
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
  "response_score",
]);

// Categorical filter allowlists — unrecognised values are silently dropped
// so an attacker can't inject arbitrary column values.
const ALLOWED_PROVIDERS = new Set(["openai", "anthropic"]);
const ALLOWED_STATUSES  = new Set(["ok", "error"]);

// Max length for free-text filter params. Prevents absurdly long query strings
// from reaching the database even though the query is parameterized.
const MAX_FILTER_LEN = 200;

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

  // ── Filter params ────────────────────────────────────────────────────────
  // Categorical filters are validated against allowlists; unrecognised values
  // become empty string (= no filter) so bad input is silently ignored rather
  // than errored. Free-text filters are length-clamped then passed as
  // parameterised values — no SQL injection risk, but we still bound them.
  const providerRaw = searchParams.get("provider") ?? "";
  const statusRaw   = searchParams.get("status")   ?? "";
  const modelRaw    = (searchParams.get("model")   ?? "").trim().slice(0, MAX_FILTER_LEN);
  const envRaw      = (searchParams.get("env")     ?? "").trim().slice(0, MAX_FILTER_LEN);
  const featureRaw  = (searchParams.get("feature") ?? "").trim().slice(0, MAX_FILTER_LEN);
  const customerUserIdRaw = (searchParams.get("customer_user_id") ?? "").trim().slice(0, MAX_FILTER_LEN);

  const providerFilter = ALLOWED_PROVIDERS.has(providerRaw) ? providerRaw : "";
  const statusFilter   = ALLOWED_STATUSES.has(statusRaw)   ? statusRaw   : "";

  const supabase = getSupabaseAdmin();

  // Build the query incrementally so filters are only applied when present.
  // Each Supabase method returns a new builder (immutable fluent chain), so
  // reassigning `query` is the idiomatic conditional-filter pattern.
  let query = supabase
    .from("request_logs")
    .select(SELECT_COLUMNS, { count: "exact" })
    .eq("clerk_org_id", orgId);

  if (providerFilter) query = query.eq("provider", providerFilter);
  if (statusFilter)   query = query.eq("status",   statusFilter);
  // ilike gives case-insensitive substring matching for free-text fields.
  // The leading wildcard prevents btree index use, but the clerk_org_id scope
  // limits the scan to org-specific rows, keeping it acceptable at typical sizes.
  if (modelRaw)   query = query.ilike("model", `%${modelRaw}%`);
  // metadata->>key extracts the jsonb field as text. eq gives exact match for
  // env (driven by a Select, so the value is always an exact known string).
  // ilike gives substring match for feature (driven by a text input).
  if (envRaw)     query = query.filter("metadata->>env",     "eq",    envRaw);
  if (featureRaw) query = query.filter("metadata->>feature", "ilike", `%${featureRaw}%`);
  // customer_user_id is a free-text input → substring match like feature.
  if (customerUserIdRaw)
    query = query.filter("metadata->>customer_user_id", "ilike", `%${customerUserIdRaw}%`);

  const { data, error, count } = await query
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
