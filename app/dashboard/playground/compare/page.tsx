import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, GitCompare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CompareClient } from "./compare-client";
import { listTemplates } from "../template-actions";

export default async function ComparePage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const templatesResult = await listTemplates();
  const initialTemplates = templatesResult.ok ? templatesResult.templates : [];

  return (
    <main className="flex w-full flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
      {/* ── Page header ── */}
      <header className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-7 shadow-sm">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-fuchsia-500/5 blur-3xl dark:bg-fuchsia-400/8" />
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-subtle text-brand-strong">
              <GitCompare className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Compare Models
              </h1>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Send one prompt and shared settings to several models at once and
                compare their responses side-by-side &mdash; latency, tokens, cost,
                and finish reason. Comparison runs use Chat Completions so every
                provider is on equal footing.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0">
            <Link href="/dashboard/playground">
              <ArrowLeft className="size-3.5" />
              Playground
            </Link>
          </Button>
        </div>
      </header>

      <CompareClient
        initialTemplates={initialTemplates}
        gatewayUrl={(process.env.BACKEND_URL ?? "").replace(/\/$/, "")}
      />
    </main>
  );
}
