import { PROBLEMS } from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { Card, CardContent } from "@/components/ui/card";

export function LandingProblems() {
  return (
    <section className="landing-section px-6 py-20 sm:px-10 sm:py-28">
      <div className="mx-auto max-w-7xl">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              The problem
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              AI infrastructure without the rebuild
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              Teams stitch together gateways, vector DBs, tool runners, and
              observability — or ship fast and pay for it in production incidents.
              Axion unifies the layer your apps actually need.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PROBLEMS.map((problem, index) => (
            <LandingReveal key={problem.title} delay={index * 80}>
              <Card className="axion-card h-full border-border/60 bg-card/70 py-0 backdrop-blur-sm">
                <CardContent className="flex flex-col gap-4 p-5">
                  <span className="flex size-10 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
                    <problem.icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold tracking-tight text-foreground">
                      {problem.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {problem.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </LandingReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
