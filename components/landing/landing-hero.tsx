import { AxionLogo, AxionLogoImage } from "@/components/axion-logo";
import { CodeBlock } from "@/components/code-block";
import { LandingCtaGroup } from "@/components/landing/landing-ctas";
import { HERO_QUICKSTART } from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";

function RoutingDiagram() {
  return (
    <div
      className="relative flex flex-col items-center gap-4 rounded-xl border border-brand-border/40 bg-card/60 p-6 backdrop-blur-sm"
      aria-hidden
    >
      <div className="flex w-full items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        <span>Your app</span>
        <span className="text-brand-strong dark:text-brand">Axion</span>
        <span>Models & tools</span>
      </div>
      <div className="flex w-full items-center justify-between gap-3">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/50 text-xs font-semibold">
          SDK
        </div>
        <div className="flex flex-1 flex-col items-center gap-1">
          <div className="h-px w-full bg-linear-to-r from-border via-brand to-border" />
          <span className="text-[10px] text-muted-foreground">gateway · memory · MCP</span>
        </div>
        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg border border-brand-border/50 bg-brand-subtle/50">
          <AxionLogoImage size={28} />
        </div>
        <div className="flex flex-1 flex-col items-center gap-1">
          <div className="h-px w-full bg-linear-to-r from-border via-brand/60 to-border" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="rounded-md border border-border/70 bg-muted/40 px-2 py-1 text-[10px] font-medium">
            OpenAI
          </div>
          <div className="rounded-md border border-border/70 bg-muted/40 px-2 py-1 text-[10px] font-medium">
            Anthropic
          </div>
        </div>
      </div>
    </div>
  );
}

export function LandingHero() {
  return (
    <section className="landing-section px-6 pb-16 pt-10 sm:px-10 sm:pb-24 sm:pt-16">
      <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <LandingReveal>
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-border/70 bg-card/80 px-4 py-1.5 text-xs font-medium text-brand-strong shadow-sm shadow-brand-glow/20 backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
              </span>
              Launching soon
            </span>

            <AxionLogoImage size={72} priority className="mb-5 lg:hidden" />

            <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              AI Infrastructure Platform
            </p>

            <AxionLogo size="hero" className="max-w-2xl" />

            <p className="mt-4 max-w-xl text-xl font-medium tracking-tight text-foreground/90 sm:text-2xl">
              The control plane for{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                production AI
              </span>
            </p>

            <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
              Start with an OpenAI-compatible gateway that routes, governs, and
              observes every model call — then grow into memory, MCP tooling, and
              agent infrastructure on the same platform.
            </p>

            <LandingCtaGroup className="mt-10 lg:justify-start" />
          </div>
        </LandingReveal>

        <LandingReveal delay={120}>
          <div className="flex flex-col gap-4">
            <RoutingDiagram />
            <CodeBlock code={HERO_QUICKSTART} language="typescript" />
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
