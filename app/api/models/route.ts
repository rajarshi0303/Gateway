import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { backend } from "@/lib/backend/client";
import type { PlaygroundModelGroup } from "@/app/dashboard/playground/models";

export const runtime = "nodejs";

const PROVIDER_DISPLAY: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};

type ModelRow = {
  model_name: string;
  provider: string;
};

async function fetchConnectedProviders(): Promise<Set<string>> {
  try {
    const res = (await backend.get("/provider-keys")) as {
      data: Array<{ provider: string }>;
    };
    return new Set(res.data.map((k) => k.provider));
  } catch {
    return new Set();
  }
}

export async function GET() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();

  const [{ data, error }, connectedProviders] = await Promise.all([
    supabase
      .from("model_pricing")
      .select("model_name, provider")
      .in("provider", ["openai", "anthropic"])
      .order("provider")
      .order("model_name"),
    fetchConnectedProviders(),
  ]);

  if (error) {
    console.error("[GET /api/models] model_pricing query failed", error);
    return NextResponse.json({ error: "Failed to load models." }, { status: 500 });
  }

  const rows = (data ?? []) as ModelRow[];

  const groups: PlaygroundModelGroup[] = (["openai", "anthropic"] as const)
    .filter((key) => connectedProviders.has(key))
    .map((key) => ({
      provider: PROVIDER_DISPLAY[key] ?? key,
      key,
      models: rows
        .filter((r) => r.provider === key)
        .map((r) => ({ id: r.model_name })),
    }))
    .filter((g) => g.models.length > 0);

  const allModels = groups.flatMap((g) => g.models);
  const preferred = allModels.find((m) => m.id === "gpt-4o-mini");
  const defaultModel = preferred?.id ?? allModels[0]?.id ?? null;

  return NextResponse.json({ groups, defaultModel });
}
