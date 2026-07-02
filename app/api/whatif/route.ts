import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { backend, BackendError } from "@/lib/backend/client";

// What-If cost simulation for the Cost Governance page. Proxies to the backend
// GET /whatif, which aggregates the historical slice and re-prices it against the
// target model. This route never computes — it forwards the query and relays the
// result.
//
// Cost Governance is admin-only, so this requires org:admin (the dashboard
// middleware doesn't cover /api/* routes). The backend re-derives the org from
// the session token — the org is never taken from the client.

export async function GET(request: Request) {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (orgRole !== "org:admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();
  for (const key of ["feature", "currentModel", "targetModel", "range"]) {
    const value = searchParams.get(key);
    if (value !== null) query.set(key, value);
  }

  try {
    const result = (await backend.get(`/whatif?${query.toString()}`)) as {
      data: unknown;
    };
    return NextResponse.json({ data: result.data });
  } catch (error) {
    if (error instanceof BackendError) {
      // Relay the backend's status (400 invalid query, 422 unpriced target, …)
      // and its user-facing message.
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[GET /api/whatif] request failed", error);
    return NextResponse.json(
      { error: "Failed to run the simulation." },
      { status: 500 },
    );
  }
}
