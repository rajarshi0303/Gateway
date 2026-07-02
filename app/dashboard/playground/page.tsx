import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";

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
    <main className="flex h-full min-h-0 flex-col">
      <DashboardPageHeader
        icon={Sparkles}
        title="Playground"
        description="Test models and prompts in real time against your gateway"
        actions={<PlaygroundNavLinks />}
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div
          className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col px-4 py-6 sm:px-6 lg:px-8"
          style={{
            backgroundImage:
              "radial-gradient(circle, oklch(0.87 0.012 60 / 0.45) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
          }}
        >
          <PlaygroundClient
            gatewayUrl={(process.env.BACKEND_URL ?? "").replace(/\/$/, "")}
            initialTemplates={initialTemplates}
          />
        </div>
      </div>
    </main>
  );
}
