"use client";

import { Cable, Check, Shield } from "lucide-react";

import { LANDING_ANCHORS, MCP_HUB_TOOLS } from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";

const FLOW_STEPS = [
  "User asks a question that needs external data",
  "Axion selects the right MCP tool from your registry",
  "Tool runs under policy — access is authorized and audited",
  "Results are sent to the AI, which returns the final answer",
] as const;

function McpFlowPreview() {
  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
        <p className="text-[11px] font-medium text-foreground">
          &quot;Summarize today&apos;s emails&quot;
        </p>
      </div>
      <div className="relative rounded-lg border border-brand-border/40 bg-brand-subtle/20 px-3 py-2 before:absolute before:-top-1 before:left-1/2 before:h-1 before:w-px before:-translate-x-1/2 before:bg-border/60 before:content-['']">
        <div className="flex items-center gap-2">
          <Shield className="size-3.5 shrink-0 text-brand-strong dark:text-brand" />
          <p className="text-[11px] font-medium text-foreground">
            MCP · Gmail — policy approved
          </p>
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground">
          12 emails fetched · read-only scope
        </p>
      </div>
      <div className="relative rounded-lg border border-border/60 bg-background/60 px-3 py-2 before:absolute before:-top-1 before:left-1/2 before:h-1 before:w-px before:-translate-x-1/2 before:bg-border/60 before:content-['']">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          AI response
        </p>
        <p className="mt-1 text-[11px] leading-relaxed text-foreground/90">
          You have 3 urgent threads: vendor contract, onboarding feedback, and
          a billing question…
        </p>
      </div>
    </div>
  );
}

export function LandingMcpHub() {
  return (
    <section
      id={LANDING_ANCHORS.mcpHub}
      className="landing-section scroll-mt-20 py-14 sm:py-20"
      aria-labelledby="mcp-hub-heading"
    >
      <div className="landing-container">
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-12">
          <LandingReveal delay={80} className="lg:order-2">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
                <Cable className="size-3.5" aria-hidden />
                MCP Hub
              </p>
              <h2
                id="mcp-hub-heading"
                className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
              >
                Connect AI to{" "}
                <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                  the tools it needs
                </span>
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
                Register MCP servers once. Axion securely orchestrates tool
                calls to Gmail, calendars, databases, internal APIs, and more with
                policy-based access and complete audit logs built in.
              </p>

              <div className="mt-6 flex flex-wrap gap-2">
                {MCP_HUB_TOOLS.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-full border border-border/60 bg-background/60 px-3 py-1 text-xs font-medium text-foreground/90"
                  >
                    {tool}
                  </span>
                ))}
              </div>

              <div className="mt-6 border-t border-border/50 pt-5">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Features
                </p>
                <ul className="mt-3 space-y-2.5">
                  {[
                    "Centralized MCP server registry",
                    "Policy-based tool access for every organization",
                    "Use your existing gateway credentials",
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
            </div>
          </LandingReveal>

          <LandingReveal delay={60} className="lg:order-1">
            <div className="axion-shimmer-top overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-lg shadow-brand-glow/10">
              <div className="border-b border-border/60 bg-muted/30 px-5 py-4">
                <p className="text-sm font-semibold text-foreground">
                  Example: email summary
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  The user asks to summarize today&apos;s emails. Axion calls
                  Gmail, fetches the inbox, and sends the content to the model.
                </p>
              </div>
              <div className="space-y-4 p-5 sm:p-6">
                <McpFlowPreview />
                <ol className="space-y-2 border-t border-border/50 pt-4">
                  {FLOW_STEPS.map((step, index) => (
                    <li
                      key={step}
                      className="flex gap-3 text-xs leading-relaxed text-muted-foreground"
                    >
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand-subtle font-mono text-[10px] font-semibold text-brand-strong dark:text-brand">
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
