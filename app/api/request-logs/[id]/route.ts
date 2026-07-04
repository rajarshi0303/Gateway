import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Fetch a single request log by id. Used for deep-linking into the Request
// Details drawer (e.g. "View in Request Logs" from the Hallucination page),
// where the target row may not be on the page the list query happens to have
// loaded. Same tenant boundary and validation as the payload route: the org is
// taken from the verified Clerk session, and a cross-org id 404s (never leaks
// existence via 403). Payload bodies stay in the dedicated /payload route.

// Columns mirror the list route (app/api/request-logs/route.ts) so a row fetched
// here normalizes to the exact same RequestLog shape the table produces.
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
  "requested_model",
  "routing_goal",
  "routing_reason",
  "response_score",
  "response_score_breakdown",
  "response_scored_at",
].join(", ");

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  // Validate before querying — id maps to a uuid column, so a malformed value
  // would otherwise surface as a Postgres 22P02 error (500).
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid request id." }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("request_logs")
    .select(SELECT_COLUMNS)
    .eq("id", id)
    .eq("clerk_org_id", orgId)
    .maybeSingle();

  if (error) {
    console.error("[GET /api/request-logs/[id]] Supabase query failed", error);
    return NextResponse.json(
      { error: "Failed to load request log." },
      { status: 500 },
    );
  }
  if (!data) {
    return NextResponse.json(
      { error: "Request log not found." },
      { status: 404 },
    );
  }

  return NextResponse.json(data);
}
