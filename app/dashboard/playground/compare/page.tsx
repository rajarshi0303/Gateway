import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { GitCompare } from "lucide-react";

import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { PlaygroundNavLinks } from "@/components/dashboard/playground-nav-links";
import { CompareClient } from "./compare-client";
import { listTemplates } from "../template-actions";

export default async function ComparePage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const templatesResult = await listTemplates();
  const initialTemplates = templatesResult.ok ? templatesResult.templates : [];

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={GitCompare}
        title="Compare models"
        description="Run the same prompt against multiple models side by side"
        actions={<PlaygroundNavLinks />}
      />

      <DashboardPageBody>
        <DashboardPageFrame
          width="full"
          className="playground-canvas gap-0 px-4 py-6 sm:px-6 lg:px-8"
        >
          <CompareClient
            initialTemplates={initialTemplates}
            gatewayUrl={(process.env.BACKEND_URL ?? "").replace(/\/$/, "")}
          />
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
