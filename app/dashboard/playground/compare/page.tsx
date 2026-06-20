import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, GitCompare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { CompareClient } from "./compare-client";
import { listTemplates } from "../template-actions";

export default async function ComparePage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const templatesResult = await listTemplates();
  const initialTemplates = templatesResult.ok ? templatesResult.templates : [];

  return (
    <main className="flex w-full flex-1 flex-col">
      <DashboardPageHeader
        icon={GitCompare}
        title="Compare Models"
        description="Run one prompt across multiple models · Compare responses side-by-side"
        badge={{ label: "Compare", variant: "default" }}
        actions={
          <Button
            asChild
            variant="outline"
            size="sm"
            className="shrink-0 gap-1.5 border-border/70 shadow-sm hover:border-brand-border hover:bg-brand-subtle/40"
          >
            <Link href="/dashboard/playground">
              <ArrowLeft className="size-3.5" />
              Playground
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
        <CompareClient
          initialTemplates={initialTemplates}
          gatewayUrl={(process.env.BACKEND_URL ?? "").replace(/\/$/, "")}
        />
      </div>
    </main>
  );
}
