import {
  LANDING_ANCHORS,
  TRUST_CARDS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { Card, CardContent } from "@/components/ui/card";

export function LandingSecurity() {
  return (
    <section
      id={LANDING_ANCHORS.security}
      className="landing-section scroll-mt-20 px-6 py-20 sm:px-10 sm:py-28"
      aria-labelledby="security-heading"
    >
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Security &amp; trust
            </p>
            <h2
              id="security-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Enterprise-grade by design
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Built for production teams who can&apos;t afford silent failures
              or runaway spend.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {TRUST_CARDS.map((card, index) => (
            <LandingReveal key={card.title} delay={index * 80}>
              <Card className="axion-card h-full border-border/60 bg-card/70 py-0">
                <CardContent className="flex gap-4 p-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
                    <card.icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight text-foreground">
                      {card.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {card.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </LandingReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
