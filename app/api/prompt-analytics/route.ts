import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { backend, BackendError } from "@/lib/backend/client";

// Prompt Analytics for the Prompt Analytics view. Proxies the backend
// GET /prompt-analytics (which aggregates prompt_name / prompt_version metadata
// tags from request_logs). Available to all signed-in org members — read-only
// analytics, like /api/analytics and /api/insights. orgId is enforced by the
// backend from the verified Clerk session token attached by backend.get; this
// handler only forwards the range + optional dimension filters + prompt_name
// (which, when set, populates the response's `versions` array for the drilldown).

const ALLOWED = [
  "range",
  "provider",
  "model",
  "env",
  "feature",
  "prompt_name",
] as const;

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
    const res = (await backend.get(`/prompt-analytics${qs ? `?${qs}` : ""}`)) as {
      data?: unknown;
    };
    // Browser-cache for 5 minutes so a page refresh (which wipes React Query's
    // in-memory cache) reuses it instead of recomputing. "private" keeps it out of
    // shared/CDN caches since the response is scoped to the signed-in org. The
    // cache key includes the query string, so each range/filter/prompt caches
    // separately.
    return NextResponse.json(
      { data: res?.data ?? null },
      { headers: { "Cache-Control": "private, max-age=300" } },
    );
  } catch (error) {
    if (error instanceof BackendError) {
      return NextResponse.json(
        { error: "Failed to load prompt analytics." },
        { status: error.status },
      );
    }
    console.error("[GET /api/prompt-analytics] request failed", error);
    return NextResponse.json(
      { error: "Failed to load prompt analytics." },
      { status: 500 },
    );
  }
}
