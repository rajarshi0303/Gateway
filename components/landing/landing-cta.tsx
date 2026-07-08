import { LandingCtaGroup } from "@/components/landing/landing-ctas";
import { LandingReveal } from "@/components/landing/landing-reveal";

export function LandingCta() {
  return (
    <section className="landing-section scroll-mt-20 py-14 sm:py-20">
      <div className="landing-container">
        <LandingReveal>
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-2xl border border-brand-border/35 bg-card/75 p-8 text-center shadow-2xl shadow-brand-glow/15 backdrop-blur-md sm:p-12 dark:bg-card/55">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand/50 to-transparent"
              aria-hidden
            />
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-border/70 bg-card/80 px-4 py-1.5 text-xs font-medium text-brand-strong shadow-sm shadow-brand-glow/20 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
              </span>
              Launching soon
            </span>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              Build the next generation of{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                AI applications
              </span>
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Be among the first to build on Axion, the AI Control Plane for
              Production Applications.
            </p>
            <LandingCtaGroup className="mt-8" />
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
