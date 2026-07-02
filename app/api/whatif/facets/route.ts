import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { backend, BackendError } from "@/lib/backend/client";

// Distinct (feature, models) pairs present in the org's logs — drives the
// What-If feature + current-model dropdowns. Proxies to the backend
// GET /whatif/facets. Admin-only, matching the rest of Cost Governance.

export async function GET(request: Request) {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (orgRole !== "org:admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range");
  const query = new URLSearchParams();
  if (range !== null) query.set("range", range);

  try {
    const result = (await backend.get(`/whatif/facets?${query.toString()}`)) as {
      data: unknown;
    };
    return NextResponse.json({ data: result.data });
  } catch (error) {
    if (error instanceof BackendError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[GET /api/whatif/facets] request failed", error);
    return NextResponse.json(
      { error: "Failed to load options." },
      { status: 500 },
    );
  }
}
