import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { GitCompare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlaygroundClient } from "./playground-client";
import { listTemplates } from "./template-actions";

export default async function PlaygroundPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const templatesResult = await listTemplates();
  const initialTemplates = templatesResult.ok ? templatesResult.templates : [];

  return (
    <main className="flex w-full flex-1 flex-col">
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
              <Sparkles className="size-5 text-brand-strong" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                Playground
              </h1>
              <p className="text-xs text-muted-foreground">
                Send prompts · Inspect requests · Generate client code
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5 border-border/70 shadow-sm hover:border-brand-border hover:bg-brand-subtle/40">
            <Link href="/dashboard/playground/compare">
              <GitCompare className="size-3.5" />
              Compare models
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex w-full flex-1 flex-col gap-5 px-6 py-6 sm:px-8">
        <PlaygroundClient
          gatewayUrl={(process.env.BACKEND_URL ?? "").replace(/\/$/, "")}
          initialTemplates={initialTemplates}
        />
      </div>
    </main>
  );
}
