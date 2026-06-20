"use client";

import Link from "next/link";
import { ArrowUpRight, GitBranch, Workflow } from "lucide-react";

import { CodeBlock } from "@/components/code-block";

const PRIORITY_FLOW = `model: "auto"
↓
1. Org routing rules     (first matching rule wins)
↓
2. routing.goal          (cheapest | fastest | best_quality | balanced)
↓
3. System default        (balanced)`;

const TASK_RULE_EXAMPLE = `{
  "model": "auto",
  "routing": {
    "goal": "cheapest",
    "task": "code_generation"
  }
}`;

const TASK_RULE_RESULT = `check rules
↓
rule matches  (task = code_generation)
↓
gpt-5.5        ← goal "cheapest" is never consulted`;

export function RoutingRulesQuickStart() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">How it works</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Rules are organization-wide IF → THEN overrides for{" "}
          <code className="font-mono text-[11px]">model: &quot;auto&quot;</code>{" "}
          requests — evaluated before any routing goal
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-muted/20 px-5 py-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground">
            <GitBranch className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Resolution priority
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Explicit business rules beat generic optimization goals. The first
              step that produces a model stops the chain — every decision is
              logged on the request.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <CodeBlock language="text" code={PRIORITY_FLOW} />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-brand-subtle/30 px-5 py-4 dark:bg-brand-subtle/10">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <Workflow className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Example: task-based override
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Attach a{" "}
              <code className="font-mono text-[11px]">routing.task</code> label
              to your request. When a rule matches, its model is used even if the
              goal says otherwise.
            </p>
          </div>
        </div>

        <div className="grid gap-4 p-5 lg:grid-cols-2">
          <CodeBlock language="JSON" code={TASK_RULE_EXAMPLE} />
          <CodeBlock language="text" code={TASK_RULE_RESULT} />
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-muted/20 px-5 py-3">
          <p className="text-[11px] text-muted-foreground">
            Full guide with token thresholds, multi-rule priority, and log fields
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
