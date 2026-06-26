import {
  HOW_IT_WORKS,
  LANDING_ANCHORS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";

export function LandingHowItWorks() {
  return (
    <section
      id={LANDING_ANCHORS.howItWorks}
      className="landing-section scroll-mt-20 px-6 py-20 sm:px-10 sm:py-28"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              How it works
            </p>
            <h2
              id="how-it-works-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Three steps to production-ready AI
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              From provider credentials to governed, observable traffic in
              minutes — not months.
            </p>
          </div>
        </LandingReveal>

        <div className="relative mt-16 grid gap-8 lg:grid-cols-3 lg:gap-6">
          <div
            className="pointer-events-none absolute top-12 right-[16.67%] left-[16.67%] hidden h-px bg-linear-to-r from-brand/20 via-brand to-brand/20 lg:block"
            aria-hidden
          />
          {HOW_IT_WORKS.map((item, index) => (
            <LandingReveal key={item.step} delay={index * 100}>
              <div className="relative flex flex-col items-center text-center lg:items-start lg:text-left">
                <div className="relative z-10 flex size-12 items-center justify-center rounded-full border-2 border-brand-border bg-card text-lg font-semibold text-brand-strong shadow-sm shadow-brand-glow/20 dark:text-brand">
                  {item.step}
                </div>
                <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
                <p className="mt-3 text-xs font-medium text-brand-strong dark:text-brand">
                  → {item.outcome}
                </p>
              </div>
            </LandingReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
