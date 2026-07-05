import { BENTO_FEATURES, LANDING_ANCHORS } from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

function FeatureStatusBadge({ status }: { status?: "live" | "roadmap" }) {
  if (!status || status === "live") return null;
  return (
    <span className="absolute top-4 right-4 rounded-full border border-border/70 bg-muted/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
      Roadmap
    </span>
  );
}

export function LandingFeaturesBento() {
  return (
    <section
      id={LANDING_ANCHORS.features}
      className="landing-section scroll-mt-20 py-14 sm:py-20"
      aria-labelledby="platform-features-heading"
    >
      <div className="landing-container">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Platform
            </p>
            <h2
              id="platform-features-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Ship today. Scale into the full stack.
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Gateway capabilities live now — memory, MCP, and hallucination
              detection on the roadmap. Everything in one control plane, not
              another patchwork of vendors.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {BENTO_FEATURES.map((feature, index) => (
            <LandingReveal
              key={feature.title}
              delay={index * 60}
              className={cn(feature.large && "md:col-span-1 lg:col-span-1")}
            >
              <div
                className={cn(
                  "group relative h-full overflow-hidden rounded-xl border border-border/60 bg-card/70 p-6 shadow-sm backdrop-blur-sm transition-all axion-card",
                  feature.status === "roadmap" && "border-dashed bg-card/50",
                  feature.large && "lg:row-span-1",
                )}
              >
                <FeatureStatusBadge status={feature.status} />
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
