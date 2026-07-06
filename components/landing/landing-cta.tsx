import { LandingCtaGroup } from "@/components/landing/landing-ctas";
import { LandingReveal } from "@/components/landing/landing-reveal";

export function LandingCta() {
  return (
    <section className="landing-section scroll-mt-20 py-14 sm:py-20">
      <div className="landing-container">
        <LandingReveal>
          <div className="relative mx-auto max-w-3xl overflow-hidden rounded-2xl border border-brand-border/35 bg-card/75 p-8 text-center shadow-2xl shadow-brand-glow/15 backdrop-blur-md sm:p-12 dark:bg-card/55">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand/50 to-transparent"
              aria-hidden
            />
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Ready to build on AI infrastructure?
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Launching soon — start with the gateway, grow into the full platform.
            </p>
            <LandingCtaGroup className="mt-8" />
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
