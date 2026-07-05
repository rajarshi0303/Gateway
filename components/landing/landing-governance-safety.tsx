"use client";

import { useState } from "react";
import { Check, Shield } from "lucide-react";

import {
  GOVERNANCE_FEATURES,
  LANDING_ANCHORS,
  type GovernanceFeature,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

function GovernancePreview({ feature }: { feature: GovernanceFeature }) {
  if (feature.id === "routing") {
    return (
      <div className="space-y-3 font-mono text-[11px]">
        <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
          <span className="text-muted-foreground">model:</span>{" "}
          <span className="text-brand-strong dark:text-brand">&quot;auto&quot;</span>
        </div>
        <div className="rounded-lg border border-border/60 bg-background/60 px-3 py-2.5">
          <p className="text-muted-foreground">if feature = support-bot</p>
          <p className="mt-1 text-foreground">→ goal: cost · cap: 8k tokens</p>
          <p className="mt-1 text-foreground/80">→ prefer: gpt-4o-mini, claude-haiku</p>
        </div>
      </div>
    );
  }

  if (feature.id === "guardrails") {
    return (
      <div className="space-y-2">
        {[
          { rule: "PII detection", status: "blocked", count: 3 },
          { rule: "Prompt injection", status: "blocked", count: 1 },
          { rule: "Keyword: SSN", status: "flagged", count: 2 },
        ].map((item) => (
          <div
            key={item.rule}
            className="flex items-center justify-between rounded-lg border border-border/60 bg-background/60 px-3 py-2"
          >
            <span className="text-[11px] font-medium text-foreground">
              {item.rule}
            </span>
            <span
              className={cn(
                "rounded px-1.5 py-0.5 font-mono text-[10px] font-medium",
                item.status === "blocked"
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
              )}
            >
              {item.count} {item.status}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4 rounded-xl border border-brand-border/40 bg-brand-subtle/20 p-4">
        <div className="text-center">
          <p className="text-2xl font-semibold tabular-nums text-foreground">72</p>
          <p className="text-[10px] text-muted-foreground">Confidence</p>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-foreground">Unsupported claim detected</p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            Response cited a policy not present in the provided context.
          </p>
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground">
        Sampled async · logged to request history
      </p>
    </div>
  );
}

export function LandingGovernanceSafety() {
  const [activeId, setActiveId] = useState(GOVERNANCE_FEATURES[0].id);
  const active = GOVERNANCE_FEATURES.find((f) => f.id === activeId)!;

  return (
    <section
      id={LANDING_ANCHORS.governance}
      className="landing-section scroll-mt-20 border-y border-border/50 bg-card/20 py-14 sm:py-20"
      aria-labelledby="governance-heading"
    >
      <div className="landing-container">
        <LandingReveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              <Shield className="size-3.5" aria-hidden />
              Governance &amp; Safety
            </p>
            <h2
              id="governance-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Control how AI{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                behaves in production
              </span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Intelligent routing rules, guardrails, and hallucination detection
              — policy-gated at the gateway, not bolted on after the fact.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-12 lg:grid lg:grid-cols-[minmax(0,17rem)_1fr] lg:items-start lg:gap-8 xl:gap-10">
          <LandingReveal delay={80}>
            <nav className="flex flex-col gap-1.5" aria-label="Governance capabilities">
              {GOVERNANCE_FEATURES.map((feature) => {
                const isActive = activeId === feature.id;
                const Icon = feature.icon;
                return (
                  <button
                    key={feature.id}
                    type="button"
                    onClick={() => setActiveId(feature.id)}
                    className={cn(
                      "group axion-card relative overflow-hidden rounded-xl border px-4 py-3.5 text-left transition-all duration-200",
                      isActive
                        ? "border-brand-border/60 bg-brand-subtle/30 shadow-[0_0_24px_-12px_var(--brand-glow)]"
                        : "border-border/50 bg-card/50 hover:border-brand-border/40 hover:bg-card/70",
                    )}
                  >
                    {isActive ? (
                      <div
                        className="pointer-events-none absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand"
                        aria-hidden
                      />
                    ) : null}
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 transition-colors",
                          isActive
                            ? "bg-brand-subtle text-brand-strong ring-brand-border/40 dark:text-brand"
                            : "bg-muted/40 text-muted-foreground ring-border/50 group-hover:text-foreground",
                        )}
                      >
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold tracking-tight text-foreground">
                          {feature.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {feature.headline}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </LandingReveal>

          <LandingReveal delay={120}>
            <div className="axion-shimmer-top overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-xl shadow-brand-glow/10">
              <div className="border-b border-border/60 bg-muted/30 px-5 py-4">
                <p className="text-sm font-semibold text-foreground">
                  {active.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {active.description}
                </p>
              </div>
              <div
                key={activeId}
                className="grid gap-6 p-5 sm:p-6 lg:grid-cols-2 animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none"
              >
                <ul className="space-y-2.5">
                  {active.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-sm text-muted-foreground"
                    >
                      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-subtle text-brand-strong dark:text-brand">
                        <Check className="size-2.5 stroke-3" aria-hidden />
                      </span>
                      {bullet}
                    </li>
                  ))}
                </ul>
                <div className="rounded-xl border border-border/60 bg-background/60 p-4">
                  <GovernancePreview feature={active} />
                </div>
              </div>
            </div>
          </LandingReveal>
        </div>
      </div>
    </section>
  );
}
