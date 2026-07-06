import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { backend, BackendError } from "@/lib/backend/client";

// AI Failure Intelligence for the Request Analytics panel. Proxies the backend
// GET /failures (which groups failures into deterministic, rule-based clusters
// from request_logs + guardrail_violations). Available to all signed-in org
// members — read-only analytics, like /api/analytics. orgId is enforced by the
// backend from the verified Clerk session token attached by backend.get; this
// handler only forwards the range + optional dimension filters.

const ALLOWED = ["range", "provider", "model", "env", "feature"] as const;

export async function GET(request: Request) {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const forwarded = new URLSearchParams();
  for (const key of ALLOWED) {
    const value = searchParams.get(key);
    if (value) forwarded.set(key, value);
  }
  const qs = forwarded.toString();

  try {
    const res = (await backend.get(`/failures${qs ? `?${qs}` : ""}`)) as {
      data?: unknown;
    };
    // Browser-cache for 5 minutes so a page refresh (which wipes React Query's
    // in-memory cache) reuses it instead of recomputing. "private" keeps it out of
    // shared/CDN caches since the response is scoped to the signed-in org. The
    // cache key includes the query string, so each range/filter caches separately.
    return NextResponse.json(
      { data: res?.data ?? [] },
      { headers: { "Cache-Control": "private, max-age=300" } },
    );
  } catch (error) {
    if (error instanceof BackendError) {
      return NextResponse.json(
        { error: "Failed to load failure intelligence." },
        { status: error.status },
      );
    }
    console.error("[GET /api/failures] request failed", error);
    return NextResponse.json(
      { error: "Failed to load failure intelligence." },
      { status: 500 },
    );
  }
}
