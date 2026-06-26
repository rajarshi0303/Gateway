import { LandingReveal } from "@/components/landing/landing-reveal";

export function LandingSolution() {
  return (
    <section className="axion-shimmer-top relative border-y border-border/50 bg-linear-to-b from-brand-subtle/30 via-card/40 to-background py-20 dark:from-brand-subtle/10 sm:py-28">
      <div className="mx-auto max-w-3xl px-6 text-center sm:px-10">
        <LandingReveal>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
            The solution
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Ship AI features without rebuilding infrastructure
          </h2>
          <p className="mt-5 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
            A drop-in proxy for OpenAI&apos;s{" "}
            <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[13px] text-foreground">
              chat/completions
            </code>{" "}
            and{" "}
            <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[13px] text-foreground">
              responses
            </code>{" "}
            endpoints. Point the official SDK at your Axion URL — get logging,
            cost tracking, guardrails, and multi-provider routing without
            changing your application code.
          </p>
        </LandingReveal>
      </div>
    </section>
  );
}
