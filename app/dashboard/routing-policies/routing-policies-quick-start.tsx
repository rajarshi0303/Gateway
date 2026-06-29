"use client";

import Link from "next/link";
import { ArrowUpRight, GitBranch, Workflow } from "lucide-react";

import { CodeBlock } from "@/components/code-block";

const RESOLUTION_FLOW = `model: "auto"
↓
metadata.feature provided?
├── Yes → Feature Routing Policy (if one exists)
└── No / no match → Default Routing Policy
↓
no policy at all → balanced default`;

const SDK_EXAMPLE = `{
  "model": "auto",
  "metadata": {
    "feature": "chat"
  }
}`;

const SDK_RESULT = `load "chat" policy
↓
goal, required capabilities,
preferred providers / models,
input-token rule
↓
best matching model is selected`;

export function RoutingPoliciesQuickStart() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">How it works</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Developers send a feature; the dashboard decides how to route it.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-muted/20 px-5 py-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground">
            <GitBranch className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Resolution order
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              A request&apos;s <code className="font-mono text-[11px]">metadata.feature</code>{" "}
              picks its policy. With no feature (or no matching policy) the default
              policy applies. Every decision is logged on the request.
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-5">
          <CodeBlock language="text" code={RESOLUTION_FLOW} />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-brand-subtle/30 px-5 py-4 dark:bg-brand-subtle/10">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <Workflow className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Example: feature-based routing
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              The SDK only declares <code className="font-mono text-[11px]">feature</code>.
              No routing goals or task labels in application code.
            </p>
          </div>
        </div>
        <div className="grid gap-4 p-5 lg:grid-cols-2">
          <CodeBlock language="JSON" code={SDK_EXAMPLE} />
          <CodeBlock language="text" code={SDK_RESULT} />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-muted/20 px-5 py-3">
          <p className="text-[11px] text-muted-foreground">
            Full guide with policy fields, the default policy, and log fields
          </p>
          <Link
            href="/docs#auto-routing"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
          >
            View documentation
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
