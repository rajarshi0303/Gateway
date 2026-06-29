import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getSupabaseAdmin } from "@/lib/supabase/admin";

const SELECT_COLUMNS = [
  "id",
  "request_id",
  "guardrail_type",
  "phase",
  "action",
  "reason",
  "model",
  "provider",
  "created_at",
].join(", ");

const ALLOWED_TYPES = new Set([
  "pii",
  "prompt_injection",
  "keyword_blocking",
  "max_input_tokens",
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
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (orgRole !== "org:admin") {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = clampInt(searchParams.get("page"), DEFAULT_PAGE, 1, Number.MAX_SAFE_INTEGER);
  const pageSize = clampInt(
    searchParams.get("pageSize"),
    DEFAULT_PAGE_SIZE,
    1,
    MAX_PAGE_SIZE,
  );
  const offset = (page - 1) * pageSize;

  const typeRaw = searchParams.get("type") ?? "";
  const typeFilter = ALLOWED_TYPES.has(typeRaw) ? typeRaw : "";

  const supabase = getSupabaseAdmin();
  let query = supabase
    .from("guardrail_violations")
    .select(SELECT_COLUMNS, { count: "exact" })
    .eq("clerk_org_id", orgId);

  if (typeFilter) query = query.eq("guardrail_type", typeFilter);

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);

  if (error) {
    console.error("[GET /api/guardrails/violations] Supabase query failed", error);
    return NextResponse.json(
      { error: "Failed to load guardrail violations." },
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
