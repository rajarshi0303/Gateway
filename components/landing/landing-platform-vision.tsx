import {
  LANDING_ANCHORS,
  PLATFORM_LAYERS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

function StatusBadge({ status }: { status: "live" | "roadmap" }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        status === "live"
          ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border border-border/70 bg-muted/50 text-muted-foreground",
      )}
    >
      {status === "live" ? "Live" : "Roadmap"}
    </span>
  );
}

export function LandingPlatformVision() {
  const stack = [...PLATFORM_LAYERS].reverse();

  return (
    <section
      id={LANDING_ANCHORS.platform}
      className="axion-shimmer-top landing-section scroll-mt-20 border-y border-border/50 bg-linear-to-b from-background via-brand-subtle/15 to-background px-6 py-20 dark:via-brand-subtle/5 sm:px-10 sm:py-28"
      aria-labelledby="platform-vision-heading"
    >
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              The platform
            </p>
            <h2
              id="platform-vision-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              More than a gateway.{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                AI infrastructure.
              </span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Axion starts as the control plane for model traffic — and grows
              into the shared layer for memory, tooling, and governed agent
              workloads. One platform, not a patchwork of point solutions.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-14 lg:grid lg:grid-cols-2 lg:items-center lg:gap-16">
          <LandingReveal delay={80}>
            <div className="relative mx-auto max-w-md lg:mx-0">
              <div
                className="pointer-events-none absolute inset-x-8 top-8 bottom-8 border-l border-dashed border-brand/25"
                aria-hidden
              />
              <div className="flex flex-col gap-4">
                {stack.map((layer, index) => (
                  <div
                    key={layer.id}
                    className={cn(
                      "group axion-card relative overflow-hidden rounded-2xl border bg-card/80 p-5 backdrop-blur-sm transition-all sm:p-6",
                      layer.status === "live"
                        ? "border-brand-border/60 shadow-[0_0_32px_-12px_var(--brand-glow)]"
                        : "border-border/50 border-dashed opacity-90",
                    )}
                    style={{ marginInlineStart: `${index * 1.25}rem` }}
                  >
                    {layer.status === "live" ? (
                      <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-brand via-brand-strong to-brand/20"
                        aria-hidden
                      />
                    ) : null}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5">
                        <span
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1",
                            layer.status === "live"
                              ? "bg-brand-subtle text-brand-strong ring-brand-border/30 dark:text-brand"
                              : "bg-muted/50 text-muted-foreground ring-border/50",
                          )}
                        >
                          <layer.icon className="size-5" aria-hidden />
                        </span>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                            {layer.title}
                          </p>
                          <h3 className="mt-1 text-base font-semibold tracking-tight text-foreground sm:text-lg">
                            {layer.headline}
                          </h3>
                        </div>
                      </div>
                      <StatusBadge status={layer.status} />
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-center text-[11px] font-medium text-muted-foreground lg:text-left">
                Foundation → intelligence → connectivity
              </p>
            </div>
          </LandingReveal>

          <div className="mt-12 flex flex-col gap-8 lg:mt-0">
            {PLATFORM_LAYERS.map((layer, index) => (
              <LandingReveal key={layer.id} delay={120 + index * 80}>
                <div className="flex gap-4">
                  <span
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ring-1",
                      layer.status === "live"
                        ? "bg-brand-subtle text-brand-strong ring-brand-border/30 dark:text-brand"
                        : "bg-muted/40 text-muted-foreground ring-border/50",
                    )}
                  >
                    <layer.icon className="size-4" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold tracking-tight text-foreground">
                        {layer.title}
                      </h3>
                      <StatusBadge status={layer.status} />
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {layer.description}
                    </p>
                    <ul className="mt-3 flex flex-col gap-1.5">
                      {layer.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="flex gap-2 text-sm text-muted-foreground"
                        >
                          <span className="mt-2 size-1 shrink-0 rounded-full bg-brand" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </LandingReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
