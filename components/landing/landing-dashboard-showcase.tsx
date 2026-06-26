import {
  Activity,
  BarChart3,
  DollarSign,
  TrendingUp,
} from "lucide-react";

import {
  SHOWCASE_BARS,
  SHOWCASE_STATS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

const ICONS = {
  amber: DollarSign,
  sky: Activity,
  emerald: TrendingUp,
  indigo: BarChart3,
} as const;

export function LandingDashboardShowcase() {
  return (
    <section
      className="landing-section px-6 py-20 sm:px-10 sm:py-28"
      aria-labelledby="dashboard-heading"
    >
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Dashboard
            </p>
            <h2
              id="dashboard-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              A command center for your AI stack
            </h2>
            <p className="mt-4 text-base text-muted-foreground sm:text-lg">
              Real-time analytics, cost breakdowns, and request visibility —
              everything your team needs to operate AI in production.
            </p>
          </div>
        </LandingReveal>

        <LandingReveal delay={100} className="mt-14">
          <div className="axion-shimmer-top overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-2xl shadow-brand-glow/10">
            <div className="flex items-center gap-2 border-b border-border/60 bg-muted/30 px-4 py-3">
              <div className="flex gap-1.5">
                <span className="size-2.5 rounded-full bg-red-400/80" />
                <span className="size-2.5 rounded-full bg-amber-400/80" />
                <span className="size-2.5 rounded-full bg-emerald-400/80" />
              </div>
              <span className="ml-2 text-xs text-muted-foreground">
                app.axion.dev/dashboard
              </span>
            </div>

            <div className="p-4 sm:p-6">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {SHOWCASE_STATS.map((stat) => {
                  const Icon = ICONS[stat.accent];
                  return (
                    <div
                      key={stat.label}
                      className="rounded-xl border border-border/60 bg-background/60 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {stat.label}
                        </span>
                        <Icon className="size-3.5 text-brand-strong dark:text-brand" />
                      </div>
                      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {stat.hint}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 grid gap-4 lg:grid-cols-5">
                <div className="rounded-xl border border-border/60 bg-background/60 p-4 lg:col-span-3">
                  <p className="text-xs font-semibold text-foreground">
                    Cost by feature
                  </p>
                  <div className="mt-4 flex h-32 items-end gap-2">
                    {SHOWCASE_BARS.map((bar) => (
                      <div
                        key={bar.label}
                        className="flex flex-1 flex-col items-center gap-2"
                      >
                        <div
                          className="w-full rounded-t-md bg-linear-to-t from-brand-strong to-brand"
                          style={{ height: `${bar.value * 2}px` }}
                        />
                        <span className="truncate text-[10px] text-muted-foreground">
                          {bar.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 lg:col-span-2">
                  <div className="rounded-xl border border-brand-border/40 bg-brand-subtle/30 p-4">
                    <p className="text-xs font-semibold text-brand-strong dark:text-brand">
                      Routing decision
                    </p>
                    <p className="mt-2 font-mono text-xs text-muted-foreground">
                      model: auto → gpt-4o-mini
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground/80">
                      rule: task=support → cheapest
                    </p>
                  </div>
                  <div className="rounded-xl border border-border/60 bg-background/60 p-4">
                    <p className="text-xs font-semibold text-foreground">
                      Error rate
                    </p>
                    <div className="mt-3 flex items-end gap-0.5">
                      {Array.from({ length: 24 }).map((_, i) => (
                        <div
                          key={i}
                          className={cn(
                            "flex-1 rounded-sm bg-chart-line/60",
                            i === 18 && "bg-chart-error/80",
                          )}
                          style={{ height: `${12 + Math.sin(i * 0.5) * 8 + 8}px` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
