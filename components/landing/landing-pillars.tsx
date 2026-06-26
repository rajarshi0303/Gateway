import Link from "next/link";
import { ArrowRight } from "lucide-react";

import {
  LANDING_ANCHORS,
  PILLARS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { Card, CardContent } from "@/components/ui/card";

export function LandingPillars() {
  return (
    <section
      id={LANDING_ANCHORS.features}
      className="landing-section scroll-mt-20 border-y border-border/50 bg-card/20 px-6 py-20 sm:px-10 sm:py-28"
      aria-labelledby="pillars-heading"
    >
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Core pillars
            </p>
            <h2
              id="pillars-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Route · Govern · Observe
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              The gateway control plane that ships today — route, govern, and
              observe every model call through one surface.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-14 grid gap-6 lg:grid-cols-3">
          {PILLARS.map((pillar, index) => (
            <LandingReveal key={pillar.id} delay={index * 100}>
              <Card className="group axion-card h-full overflow-hidden border-border/60 bg-card/80 py-0">
                <div className="h-0.5 bg-linear-to-r from-brand via-brand-strong to-brand/20" />
                <CardContent className="flex h-full flex-col p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
                      <pillar.icon className="size-5" aria-hidden />
                    </span>
                    <span className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
                      {pillar.title}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
                    {pillar.headline}
                  </h3>
                  <ul className="mt-4 flex flex-1 flex-col gap-2.5">
                    {pillar.bullets.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex gap-2 text-sm leading-relaxed text-muted-foreground"
                      >
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-brand" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={pillar.href}
                    className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand-strong transition-colors hover:text-brand dark:text-brand"
                  >
                    Learn more
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </CardContent>
              </Card>
            </LandingReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
