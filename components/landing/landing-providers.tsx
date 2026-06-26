import { ArrowLeftRight } from "lucide-react";

import { PROVIDER_SHOWCASE } from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { ProviderLogo } from "@/components/provider-logo";
import { cn } from "@/lib/utils";

function ProviderCard({
  provider,
  className,
}: {
  provider: (typeof PROVIDER_SHOWCASE)[number];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group axion-card relative w-full max-w-62 overflow-hidden rounded-2xl border border-border/60 bg-card/80 p-5 backdrop-blur-sm sm:p-6",
        className,
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-linear-to-br from-brand-subtle/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden
      />
      <div className="relative flex items-start gap-3.5">
        <ProviderLogo provider={provider.id} size={44} />
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-sm font-semibold tracking-tight text-foreground">
            {provider.name}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            BYOK · encrypted at rest
          </p>
        </div>
      </div>
      <div className="relative mt-4 flex flex-wrap gap-1.5">
        {provider.models.map((model) => (
          <span
            key={model}
            className="rounded-md border border-border/50 bg-muted/40 px-2 py-0.5 font-mono text-[10px] font-medium text-foreground/80"
          >
            {model}
          </span>
        ))}
      </div>
    </div>
  );
}

function ApiHub() {
  return (
    <div className="relative flex flex-col items-center gap-3 px-2 text-center">
      <div className="absolute -inset-6 rounded-full bg-brand/10 blur-2xl dark:bg-brand/15" aria-hidden />
      <div className="relative flex size-14 items-center justify-center rounded-2xl border border-brand-border/60 bg-card shadow-[0_0_32px_-8px_var(--brand-glow)] ring-1 ring-brand/20">
        <ArrowLeftRight className="size-6 text-brand-strong dark:text-brand" aria-hidden />
      </div>
      <div className="relative space-y-1">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
          One surface
        </p>
        <p className="font-mono text-[11px] text-muted-foreground">
          chat/completions · responses
        </p>
      </div>
    </div>
  );
}

export function LandingProviders() {
  const [openai, anthropic] = PROVIDER_SHOWCASE;

  return (
    <section
      className="axion-shimmer-top relative overflow-hidden border-y border-border/50 bg-linear-to-b from-card/30 via-brand-subtle/20 to-card/20 py-16 dark:from-card/10 dark:via-brand-subtle/5 dark:to-card/10 sm:py-20"
      aria-labelledby="providers-heading"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,var(--brand-glow),transparent_70%)] opacity-40"
        aria-hidden
      />

      <div className="relative mx-auto max-w-7xl px-6 sm:px-10">
        <LandingReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              Model routing
            </p>
            <h2
              id="providers-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Any model.{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                One endpoint.
              </span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Frontier proprietary and fast-moving releases — route between them
              with a single{" "}
              <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[13px] text-foreground">
                model
              </code>{" "}
              string. Same OpenAI-compatible API, zero client rewrite.
            </p>
          </div>
        </LandingReveal>

        <LandingReveal delay={100}>
          <div className="mt-12 lg:mt-14">
            {/* Desktop: providers flanking a central API hub */}
            <div className="hidden items-center justify-center gap-6 lg:flex lg:gap-10">
              <ProviderCard provider={openai} />
              <div className="flex min-w-28 flex-col items-center gap-3">
                <div className="h-px w-full bg-linear-to-r from-transparent via-brand/50 to-brand/50" />
                <ApiHub />
                <div className="h-px w-full bg-linear-to-r from-brand/50 via-brand/50 to-transparent" />
              </div>
              <ProviderCard provider={anthropic} />
            </div>

            {/* Mobile / tablet: stacked layout */}
            <div className="flex flex-col items-center gap-5 lg:hidden">
              <div className="grid w-full max-w-md gap-4 sm:grid-cols-2">
                <ProviderCard provider={openai} className="max-w-none" />
                <ProviderCard provider={anthropic} className="max-w-none" />
              </div>
              <div className="flex w-full max-w-md items-center gap-3">
                <div className="h-px flex-1 bg-linear-to-r from-transparent via-border to-brand/40" />
                <ApiHub />
                <div className="h-px flex-1 bg-linear-to-r from-brand/40 via-border to-transparent" />
              </div>
            </div>
          </div>
        </LandingReveal>

        <LandingReveal delay={180}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {["OpenAI-compatible", "Official SDKs", "Drop-in baseURL"].map(
              (label) => (
                <span
                  key={label}
                  className="rounded-full border border-border/60 bg-card/70 px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-sm"
                >
                  {label}
                </span>
              ),
            )}
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
