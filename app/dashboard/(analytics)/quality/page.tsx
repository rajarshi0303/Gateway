import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { backend } from "@/lib/backend/client";
import {
  qualityScoresSchema,
  EMPTY_QUALITY_SCORES,
  type QualityScores,
} from "@/lib/validations/quality";
import { QualityShell } from "./quality-shell";

async function fetchQualityScores(): Promise<{
  scores: QualityScores;
  error: string | null;
}> {
  try {
    const res = (await backend.get("/quality")) as { data?: unknown };
    const parsed = qualityScoresSchema.safeParse(res?.data);
    return {
      scores: parsed.success ? parsed.data : EMPTY_QUALITY_SCORES,
      error: null,
    };
  } catch {
    return {
      scores: EMPTY_QUALITY_SCORES,
      error: "Failed to load the AI Quality Score.",
    };
  }
}

export default async function QualityPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { scores, error } = await fetchQualityScores();

  return (
    <main className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
          {scores.computedAt ? (
            <p className="text-[11px] font-medium text-muted-foreground">
              Last computed{" "}
              {new Date(scores.computedAt).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          ) : null}

          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          ) : (
            <QualityShell scores={scores} />
          )}
        </div>
      </div>
    </main>
  );
}
