import { BENTO_FEATURES } from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

export function LandingFeaturesBento() {
  return (
    <section
      className="landing-section px-6 py-20 sm:px-10 sm:py-28"
      aria-labelledby="platform-features-heading"
    >
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Platform
            </p>
            <h2
              id="platform-features-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Everything in one control plane
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              From routing rules to spend forecasts — a full platform for teams
              shipping AI at scale.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {BENTO_FEATURES.map((feature, index) => (
            <LandingReveal
              key={feature.title}
              delay={index * 60}
              className={cn(feature.large && "md:col-span-1 lg:col-span-1")}
            >
              <div
                className={cn(
                  "group relative h-full overflow-hidden rounded-xl border border-border/60 bg-card/70 p-6 shadow-sm backdrop-blur-sm transition-all axion-card",
                  feature.large && "lg:row-span-1",
                )}
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand-border/50 to-transparent"
                  aria-hidden
                />
                <span className="flex size-9 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
                  <feature.icon className="size-4" aria-hidden />
                </span>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            </LandingReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
