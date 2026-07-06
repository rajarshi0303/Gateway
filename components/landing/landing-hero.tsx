import { AxionLogo, AxionLogoImage } from "@/components/axion-logo";
import { LandingCtaGroup } from "@/components/landing/landing-ctas";
import { LandingReveal } from "@/components/landing/landing-reveal";

export function LandingHero() {
  return (
    <section
      id="hero"
      className="landing-section relative scroll-mt-20 overflow-hidden pb-12 pt-8 sm:pb-20 sm:pt-12"
      aria-labelledby="hero-heading"
    >
      <div className="landing-hero-spotlight" aria-hidden />
      <div className="landing-container relative">
        <LandingReveal>
          <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-border/70 bg-card/80 px-4 py-1.5 text-xs font-medium text-brand-strong shadow-sm shadow-brand-glow/20 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
              </span>
              Launching soon
            </span>

            <AxionLogoImage size={72} priority className="mb-5" />

            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              AI Infrastructure Platform
            </p>

            <AxionLogo size="hero" className="max-w-2xl" />

            <h1
              id="hero-heading"
              className="mt-4 text-xl font-semibold tracking-tight text-foreground sm:text-2xl lg:text-3xl lg:leading-tight"
            >
              The AI Control Plane for{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                Production Applications
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Connect AI providers, memory, and MCP tools through a single API.
              Axion intelligently routes every request, provides the right
              context, and securely orchestrates external tools — so you can
              build production-ready AI applications faster.
            </p>

            <LandingCtaGroup className="mt-10" />
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
