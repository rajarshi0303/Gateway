import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getOrgLogPayloads, setOrgLogPayloads } from "@/lib/org-settings";
import { updateOrgSettingsSchema } from "@/lib/validations/organization-settings";

// GET — current organization settings. Any signed-in member with an active org
// may read; they only ever see their own org's row.
export async function GET() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const logPayloads = await getOrgLogPayloads(orgId);
    return NextResponse.json({ log_payloads: logPayloads });
  } catch (error) {
    console.error("[GET /api/organization-settings] read failed", error);
    return NextResponse.json(
      { error: "Failed to load organization settings." },
      { status: 500 },
    );
  }
}

// PATCH — update organization settings. Restricted to org admins: this controls
// whether sensitive prompt/response payloads are persisted, so we re-check the
// role at the data boundary (the middleware gate alone is not sufficient — a
// route handler can be called directly).
export async function PATCH(request: Request) {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (orgRole !== "org:admin") {
    return NextResponse.json(
      { error: "Only organization admins can change this setting." },
      { status: 403 },
    );
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateOrgSettingsSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request body." },
      { status: 400 },
    );
  }

  try {
    const logPayloads = await setOrgLogPayloads(orgId, parsed.data.log_payloads);
    return NextResponse.json({ log_payloads: logPayloads });
  } catch (error) {
    console.error("[PATCH /api/organization-settings] update failed", error);
    return NextResponse.json(
      { error: "Failed to update organization settings." },
      { status: 500 },
    );
  }
}
