import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

// Full request/response bodies live in request_log_payloads (1:1 with
// request_logs, see migration 012) and can be large, so they are fetched
// on demand per row rather than included in the request-logs list query.
// Any signed-in member with an active org may read; they only ever see their
// own org's rows.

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

  // 1. Verify the request log exists AND belongs to the caller's org. This is
  //    the tenant boundary — request_log_payloads has no clerk_org_id column.
  //    404 (not 403) so cross-org ids don't leak existence.
  const { data: log, error: logError } = await supabase
    .from("request_logs")
    .select("id")
    .eq("id", id)
    .eq("clerk_org_id", orgId)
    .maybeSingle();

  if (logError) {
    console.error(
      "[GET /api/request-logs/[id]/payload] ownership check failed",
      logError,
    );
    return NextResponse.json(
      { error: "Failed to load request payload." },
      { status: 500 },
    );
  }
  if (!log) {
    return NextResponse.json(
      { error: "Request log not found." },
      { status: 404 },
    );
  }

  // 2. Fetch the payload. Absent row ⇒ payload logging was off for this
  //    request; we return nulls so the client shows an empty state.
  const { data: payload, error: payloadError } = await supabase
    .from("request_log_payloads")
    .select("request_body, response_body")
    .eq("request_log_id", id)
    .maybeSingle();

  if (payloadError) {
    console.error(
      "[GET /api/request-logs/[id]/payload] payload read failed",
      payloadError,
    );
    return NextResponse.json(
      { error: "Failed to load request payload." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    request_body: payload?.request_body ?? null,
    response_body: payload?.response_body ?? null,
  });
}
