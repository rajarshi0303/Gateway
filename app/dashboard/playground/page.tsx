import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";

import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { PlaygroundNavLinks } from "@/components/dashboard/playground-nav-links";
import { PlaygroundClient } from "./playground-client";
import { listTemplates } from "./template-actions";

export default async function PlaygroundPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const templatesResult = await listTemplates();
  const initialTemplates = templatesResult.ok ? templatesResult.templates : [];

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={Sparkles}
        title="Playground"
        description="Test models and prompts in real time against your gateway"
        actions={<PlaygroundNavLinks />}
      />

      <DashboardPageBody>
        <DashboardPageFrame
          width="full"
          className="playground-canvas gap-0 px-4 py-6 sm:px-6 lg:px-8"
        >
          <PlaygroundClient
            gatewayUrl={(process.env.BACKEND_URL ?? "").replace(/\/$/, "")}
            initialTemplates={initialTemplates}
          />
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
