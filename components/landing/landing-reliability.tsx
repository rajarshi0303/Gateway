import { Route, Zap } from "lucide-react";

import {
  RELIABILITY_ITEMS,
  ROUTING_ITEMS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { Card, CardContent } from "@/components/ui/card";

function FlowDiagram() {
  const nodes = ["Request", "Rules", "Provider", "Fallback"];
  return (
    <div
      className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-3"
      aria-hidden
    >
      {nodes.map((node, i) => (
        <div key={node} className="flex items-center gap-2 sm:gap-3">
          <div className="rounded-lg border border-brand-border/50 bg-brand-subtle/40 px-3 py-2 text-xs font-medium text-foreground">
            {node}
          </div>
          {i < nodes.length - 1 ? (
            <div className="hidden h-px w-6 bg-linear-to-r from-brand/40 to-brand sm:block" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function LandingReliability() {
  return (
    <section
      className="landing-section border-y border-border/50 bg-card/20 px-6 py-20 sm:px-10 sm:py-28"
      aria-labelledby="reliability-heading"
    >
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Reliability
            </p>
            <h2
              id="reliability-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Built for production traffic
            </h2>
          </div>
        </LandingReveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-2">
          <LandingReveal>
            <Card className="axion-card h-full border-border/60 bg-card/80 py-0">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
                    <Zap className="size-5" aria-hidden />
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight">
                    Reliability
                  </h3>
                </div>
                <ul className="mt-5 space-y-3">
                  {RELIABILITY_ITEMS.map((item) => (
                    <li
                      key={item}
                      className="flex gap-2 text-sm text-muted-foreground"
                    >
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-brand" />
                      {item}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </LandingReveal>

          <LandingReveal delay={100}>
            <Card className="axion-card h-full border-border/60 bg-card/80 py-0">
              <CardContent className="p-6">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
                    <Route className="size-5" aria-hidden />
                  </span>
                  <h3 className="text-lg font-semibold tracking-tight">
                    Intelligent routing
                  </h3>
                </div>
                <ul className="mt-5 space-y-3">
                  {ROUTING_ITEMS.map((item) => (
                    <li
                      key={item}
                      className="flex gap-2 text-sm text-muted-foreground"
                    >
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-brand" />
                      {item}
                    </li>
                  ))}
                </ul>
                <FlowDiagram />
              </CardContent>
            </Card>
          </LandingReveal>
        </div>
      </div>
    </section>
  );
}
