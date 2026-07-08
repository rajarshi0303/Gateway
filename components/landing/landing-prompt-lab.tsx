"use client";

import { useState } from "react";
import { Check, FlaskConical } from "lucide-react";

import {
  LANDING_ANCHORS,
  PROMPT_LAB_FEATURES,
  type PromptLabFeature,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

function PlaygroundPreview() {
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          System
        </p>
        <p className="mt-1 text-[11px] text-foreground/90">
          You are a helpful support agent…
        </p>
      </div>
      <div className="rounded-lg border border-brand-border/40 bg-brand-subtle/20 px-3 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          User
        </p>
        <p className="mt-1 text-[11px] text-foreground/90">
          How do I reset my API key?
        </p>
      </div>
      <div className="rounded-lg border border-border/60 bg-background/80 px-3 py-2.5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-strong dark:text-brand">
          gpt-4o-mini · 412ms · $0.0018
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          Go to Dashboard → API Keys → Create key…
        </p>
      </div>
    </div>
  );
}

function ComparePreview() {
  const columns = [
    { model: "gpt-4o-mini", latency: "412ms", cost: "$0.0018" },
    { model: "claude-haiku", latency: "380ms", cost: "$0.0012" },
    { model: "gpt-4o", latency: "1.1s", cost: "$0.0094" },
  ];

  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {columns.map((col) => (
        <div
          key={col.model}
          className="rounded-lg border border-border/60 bg-background/60 p-2.5"
        >
          <p className="truncate font-mono text-[10px] font-medium text-foreground">
            {col.model}
          </p>
          <p className="mt-1 text-[10px] tabular-nums text-muted-foreground">
            {col.latency} · {col.cost}
          </p>
          <div className="mt-2 h-12 rounded bg-muted/30" />
        </div>
      ))}
    </div>
  );
}

function PromptLabPreview({ feature }: { feature: PromptLabFeature }) {
  return feature.id === "playground" ? <PlaygroundPreview /> : <ComparePreview />;
}

export function LandingPromptLab() {
  const [activeId, setActiveId] = useState(PROMPT_LAB_FEATURES[0].id);

  return (
    <section
      id={LANDING_ANCHORS.promptLab}
      className="landing-section scroll-mt-20 py-14 sm:py-20"
      aria-labelledby="prompt-lab-heading"
    >
      <div className="landing-container">
        <LandingReveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              <FlaskConical className="size-3.5" aria-hidden />
              Prompt Lab
            </p>
            <h2
              id="prompt-lab-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Test before you{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                ship
              </span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Experiment with prompts, compare models side by side, inspect every
              request and response, and choose the best model all without leaving
              the dashboard.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {PROMPT_LAB_FEATURES.map((feature, index) => {
            const isActive = activeId === feature.id;
            const Icon = feature.icon;
            return (
              <LandingReveal key={feature.id} delay={80 + index * 60}>
                <button
                  type="button"
                  onClick={() => setActiveId(feature.id)}
                  className={cn(
                    "group axion-card h-full w-full overflow-hidden rounded-2xl border bg-card/70 text-left backdrop-blur-sm transition-all duration-300",
                    isActive
                      ? "border-brand-border/60 shadow-[0_0_32px_-12px_var(--brand-glow)]"
                      : "border-border/50 hover:border-brand-border/45",
                  )}
                >
                  <div className="border-b border-border/50 px-5 py-4 sm:px-6">
                    <div className="flex items-start gap-3">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-105",
                          isActive
                            ? "bg-brand-subtle text-brand-strong ring-brand-border/40 dark:text-brand"
                            : "bg-muted/40 text-muted-foreground ring-border/50",
                        )}
                      >
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <div>
                        <h3 className="text-lg font-semibold tracking-tight text-foreground">
                          {feature.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {feature.description}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4 px-5 py-4 sm:px-6 sm:py-5">
                    <ul className="space-y-2">
                      {feature.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex items-start gap-2 text-sm text-muted-foreground"
                        >
                          <Check
                            className="mt-0.5 size-3.5 shrink-0 text-brand-strong dark:text-brand"
                            aria-hidden
                          />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                    <div
                      className={cn(
                        "rounded-xl border border-border/60 bg-background/50 p-4 transition-opacity duration-300",
                        isActive ? "opacity-100" : "opacity-60",
                      )}
                    >
                      <PromptLabPreview feature={feature} />
                    </div>
                  </div>
                </button>
              </LandingReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
