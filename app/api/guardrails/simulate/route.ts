import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { backend, BackendError } from "@/lib/backend/client";

// Policy Simulator — proxies a pasted prompt to the backend POST /guardrails/simulate,
// which runs the org's SAVED guardrail config against it and returns the verdict of
// every active guardrail plus the overall decision. Read-only: the backend logs
// nothing and writes nothing, so this never touches the normal request path.
//
// Guardrails is admin-only, so this requires org:admin (the dashboard middleware
// doesn't cover /api/* routes). The backend re-derives the org from the session
// token — the org is never taken from the client.

export async function POST(request: Request) {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (orgRole !== "org:admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  let prompt: unknown;
  try {
    const body = (await request.json()) as { prompt?: unknown };
    prompt = body?.prompt;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return NextResponse.json({ error: "Enter a prompt to simulate." }, { status: 400 });
  }

  try {
    const result = (await backend.post("/guardrails/simulate", { prompt })) as {
      data: unknown;
    };
    return NextResponse.json({ data: result.data });
  } catch (error) {
    if (error instanceof BackendError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[POST /api/guardrails/simulate] request failed", error);
    return NextResponse.json(
      { error: "Failed to run the simulation." },
      { status: 500 },
    );
  }
}
