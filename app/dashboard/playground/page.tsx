import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { GitCompare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { PlaygroundClient } from "./playground-client";
import { listTemplates } from "./template-actions";

export default async function PlaygroundPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const templatesResult = await listTemplates();
  const initialTemplates = templatesResult.ok ? templatesResult.templates : [];

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={Sparkles}
        title="Playground"
        description="Send prompts · Inspect requests · Generate client code"
        badge={{ label: "Live", variant: "live" }}
        actions={
          <Button
            asChild
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5 border-border/70 shadow-sm hover:border-brand-border hover:bg-brand-subtle/40"
          >
            <Link href="/dashboard/playground/compare">
              <GitCompare className="size-3.5" />
              Compare models
            </Link>
          </Button>
        }
      />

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
    </main>
  );
}
