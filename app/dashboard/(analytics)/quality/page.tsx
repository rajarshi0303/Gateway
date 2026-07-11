import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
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
    <DashboardPage>
      <DashboardPageBody>
        <DashboardPageFrame width="full" className="gap-0">
          {error ? (
            <DashboardAlert>{error}</DashboardAlert>
          ) : (
            <QualityShell scores={scores} />
          )}
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
