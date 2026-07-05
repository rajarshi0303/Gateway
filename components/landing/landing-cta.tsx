import { LandingCtaGroup } from "@/components/landing/landing-ctas";
import { LandingReveal } from "@/components/landing/landing-reveal";

export function LandingCta() {
  return (
    <section className="landing-section py-14 sm:py-20">
      <div className="landing-container">
        <LandingReveal>
          <div className="relative mx-auto max-w-3xl overflow-hidden rounded-2xl border border-brand-border/40 bg-linear-to-br from-brand-subtle/50 via-card to-card p-8 text-center shadow-lg shadow-brand-glow/10 sm:p-12">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-brand via-brand-strong to-brand/20"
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
