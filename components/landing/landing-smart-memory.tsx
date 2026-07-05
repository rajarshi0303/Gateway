"use client";

import { Brain, Check } from "lucide-react";

import {
  LANDING_ANCHORS,
  SMART_MEMORY_CONNECTORS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

const FLOW_STEPS = [
  "Find previous conversations and memories",
  "Pull relevant context from connected apps",
  "Enrich the prompt automatically",
  "Send to the AI — developer never attaches context manually",
] as const;

function MemoryFlowPreview() {
  return (
    <div className="space-y-3 font-mono text-[11px]">
      <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
        <span className="text-muted-foreground">POST /chat</span>
        <p className="mt-1 text-foreground">
          user_id: <span className="text-brand-strong dark:text-brand">user_123</span>
        </p>
        <p className="text-foreground/90">
          message: &quot;Summarize this report.&quot;
        </p>
      </div>
      <div className="rounded-lg border border-brand-border/30 bg-brand-subtle/15 px-3 py-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Injected context
        </p>
        <p className="mt-1 text-foreground/90">
          Sarah prefers concise answers. Last session: Q4 budget review.
        </p>
      </div>
      <div className="rounded-lg border border-border/60 bg-background/60 px-3 py-2">
        <p className="text-muted-foreground">→ Concise summary returned</p>
      </div>
    </div>
  );
}

export function LandingSmartMemory() {
  return (
    <section
      id={LANDING_ANCHORS.smartMemory}
      className="landing-section scroll-mt-20 border-y border-border/50 bg-card/20 py-14 sm:py-20"
      aria-labelledby="smart-memory-heading"
    >
      <div className="landing-container">
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
          <LandingReveal>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
                  <Brain className="size-3.5" aria-hidden />
                  Smart Memory
                </p>
                <span className="rounded-full border border-border/70 bg-muted/50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Coming soon
                </span>
              </div>
              <h2
                id="smart-memory-heading"
                className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
              >
                Context that stays{" "}
                <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                  current — automatically
                </span>
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
                Enable Smart Memory and send a user or conversation ID. Axion
                retrieves relevant memories, syncs data from connected apps, and
                enriches every prompt — no custom RAG or ingestion pipelines.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {SMART_MEMORY_CONNECTORS.map((connector) => (
                  <span
                    key={connector}
                    className="rounded-full border border-border/60 bg-background/60 px-3 py-1 text-xs font-medium text-foreground/90"
                  >
                    {connector}
                  </span>
                ))}
                <span className="rounded-full border border-dashed border-border/60 px-3 py-1 text-xs text-muted-foreground">
                  + more connectors
                </span>
              </div>

              <ul className="mt-6 space-y-2.5">
                {[
                  "Auto update, delete, and manage memories",
                  "Memory stats sync from connected apps — zero pipeline work",
                  "Scoped per org, app, or customer",
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-muted-foreground"
                  >
                    <Check
                      className="mt-0.5 size-4 shrink-0 text-brand-strong dark:text-brand"
                      aria-hidden
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </LandingReveal>

          <LandingReveal delay={100}>
            <div className="axion-shimmer-top overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-lg shadow-brand-glow/10">
              <div className="border-b border-border/60 bg-muted/30 px-5 py-4">
                <p className="text-sm font-semibold text-foreground">
                  Example: remembered preferences
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Last week Sarah said she prefers concise answers. Today she
                  asks for a report summary — Axion injects that context
                  automatically.
                </p>
              </div>
              <div className="space-y-5 p-5 sm:p-6">
                <MemoryFlowPreview />
                <ol className="space-y-2 border-t border-border/50 pt-4">
                  {FLOW_STEPS.map((step, index) => (
                    <li
                      key={step}
                      className="flex gap-3 text-xs leading-relaxed text-muted-foreground"
                    >
                      <span
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-subtle font-mono text-[10px] font-semibold text-brand-strong dark:text-brand",
                        )}
                      >
                        {index + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </LandingReveal>
        </div>
      </div>
    </section>
  );
}
