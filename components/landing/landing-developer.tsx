"use client";

import { useState } from "react";

import { CodeBlock } from "@/components/code-block";
import {
  CODE_EXAMPLES,
  DEV_STATS,
  LANDING_ANCHORS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "typescript", label: "TypeScript" },
  { id: "python", label: "Python" },
  { id: "curl", label: "curl" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function LandingDeveloper() {
  const [active, setActive] = useState<TabId>("typescript");

  return (
    <section
      id={LANDING_ANCHORS.developers}
      className="landing-section scroll-mt-20 border-y border-border/50 bg-card/20 px-6 py-20 sm:px-10 sm:py-28"
      aria-labelledby="developers-heading"
    >
      <div className="mx-auto grid max-w-7xl items-start gap-12 lg:grid-cols-2 lg:gap-16">
        <LandingReveal>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Developer experience
            </p>
            <h2
              id="developers-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              No new SDK. Change two lines.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Axion speaks the OpenAI API natively. Install the official SDK,
              set{" "}
              <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[13px]">
                baseURL
              </code>{" "}
              and{" "}
              <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[13px]">
                apiKey
              </code>
              , and every call flows through Axion — with logging, cost
              tracking, and routing built in. The same integration path extends
              as the platform adds memory and MCP.
            </p>

            <div className="mt-10 grid grid-cols-3 gap-4">
              {DEV_STATS.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border/60 bg-card/60 p-4 text-center backdrop-blur-sm"
                >
                  <p className="text-lg font-semibold tracking-tight text-foreground">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-muted-foreground">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </LandingReveal>

        <LandingReveal delay={120}>
          <div className="overflow-hidden rounded-xl border border-border/60 bg-card/50 shadow-sm">
            <div className="flex border-b border-border/60 bg-muted/30">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActive(tab.id)}
                  className={cn(
                    "flex-1 px-4 py-2.5 text-xs font-medium transition-colors",
                    active === tab.id
                      ? "border-b-2 border-brand bg-card/80 text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="p-1">
              <CodeBlock
                code={CODE_EXAMPLES[active]}
                language={active === "curl" ? "bash" : active}
              />
            </div>
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
