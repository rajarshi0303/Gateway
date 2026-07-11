"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  GitBranch,
  Lock,
  Route,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { AxionLogoImage } from "@/components/axion-logo";
import { CodeBlock } from "@/components/code-block";
import {
  INTELLIGENT_ROUTING_EXAMPLE,
  INTELLIGENT_ROUTING_RULES,
  LANDING_ANCHORS,
  MODEL_SWITCH_EXAMPLE,
  PROVIDER_SHOWCASE,
  RELIABILITY_FEATURES,
  type ProviderShowcase,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { ProviderLogo } from "@/components/provider-logo";
import { cn } from "@/lib/utils";

const ENDPOINTS = [
  { label: "chat/completions", active: true },
  { label: "responses", active: true },
  { label: 'model: "auto"', active: true },
] as const;

const COMPAT_ITEMS = [
  "OpenAI-compatible API",
  "Official SDKs",
  "Drop-in baseURL",
] as const;

function ShowcaseLogo({
  provider,
  size = 32,
  active = false,
}: {
  provider: ProviderShowcase;
  size?: number;
  active?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative shrink-0 rounded-lg bg-background p-0.5 ring-1 transition-all duration-300",
        active
          ? "ring-brand-border/70 shadow-[0_0_16px_-4px_var(--brand-glow)]"
          : "ring-border/40 group-hover:ring-brand-border/50",
      )}
    >
      <ProviderLogo provider={provider.id} size={size} />
    </div>
  );
}

function ProviderTile({
  provider,
  active,
  onHover,
  onLeave,
}: {
  provider: ProviderShowcase;
  active: boolean;
  onHover: () => void;
  onLeave: () => void;
}) {
  const visibleModels = provider.models.slice(0, 2);

  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
      onFocus={onHover}
      onBlur={onLeave}
      className={cn(
        "group axion-card relative w-full rounded-xl border bg-card/60 p-3.5 text-left backdrop-blur-sm transition-all duration-300 motion-reduce:transition-none sm:p-4",
        active
          ? "border-brand-border/60 bg-brand-subtle/25 shadow-[0_0_24px_-10px_var(--brand-glow)]"
          : "border-border/45 hover:border-brand-border/45 hover:bg-card/80",
      )}
    >
      <div className="flex items-center gap-2.5">
        <ShowcaseLogo provider={provider} active={active} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium tracking-tight text-foreground">
            {provider.name}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <Lock className="size-3 shrink-0 opacity-60" aria-hidden />
            BYOK
          </p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-1">
        {visibleModels.map((model) => (
          <span
            key={model}
            className={cn(
              "rounded-md px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wide transition-colors duration-300",
              active
                ? "bg-brand-subtle/80 text-brand-strong dark:text-brand"
                : "bg-muted/40 text-muted-foreground group-hover:text-foreground/80",
            )}
          >
            {model}
          </span>
        ))}
      </div>
    </button>
  );
}

function RoutingFlow({
  activeId,
  onHover,
  onLeave,
}: {
  activeId: string | null;
  onHover: (id: string) => void;
  onLeave: () => void;
}) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border/50 bg-card/40 px-3 py-4 sm:px-5 sm:py-5">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_50%_50%,var(--brand-glow),transparent_72%)] opacity-15"
        aria-hidden
      />

      <div className="relative grid items-center gap-4 lg:grid-cols-[auto_1fr_auto_1fr_minmax(0,1fr)] lg:gap-3">
        <div className="flex items-center gap-3 lg:flex-col lg:gap-1.5 lg:text-center">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground lg:order-first">
            Your app
          </span>
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30 font-mono text-[11px] font-semibold text-foreground/80">
            SDK
          </div>
        </div>

        <div className="hidden flex-col items-center justify-center gap-1 lg:flex">
          <div className="relative h-px w-full">
            <div
              className="absolute inset-0 bg-linear-to-r from-border via-brand/50 to-border"
              aria-hidden
            />
            <div
              className="absolute inset-0 animate-pulse bg-linear-to-r from-transparent via-brand to-transparent opacity-35 motion-reduce:animate-none"
              aria-hidden
            />
          </div>
          <span className="text-[9px] font-medium text-muted-foreground">
            baseURL
          </span>
        </div>

        <div className="flex items-center gap-3 lg:flex-col lg:gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand-strong dark:text-brand lg:order-first">
            Axion
          </span>
          <div className="relative shrink-0">
            <div
              className="absolute -inset-2 rounded-full bg-brand/10 blur-lg motion-reduce:blur-none"
              aria-hidden
            />
            <div className="relative flex size-11 items-center justify-center rounded-xl border border-brand-border/50 bg-card shadow-[0_4px_24px_-8px_var(--brand-glow)] ring-1 ring-brand/15">
              <AxionLogoImage size={26} />
            </div>
          </div>
        </div>

        <div className="hidden lg:block" aria-hidden>
          <div className="h-px w-full bg-linear-to-r from-brand/35 via-brand/15 to-border/40" />
        </div>

        <div className="min-w-0 lg:col-span-1">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Any providers · one endpoint
          </p>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {PROVIDER_SHOWCASE.map((provider) => {
              const isActive = activeId === provider.id;
              return (
                <button
                  key={provider.id}
                  type="button"
                  onMouseEnter={() => onHover(provider.id)}
                  onMouseLeave={onLeave}
                  onFocus={() => onHover(provider.id)}
                  onBlur={onLeave}
                  aria-label={provider.name}
                  className={cn(
                    "rounded-md p-0.5 transition-all duration-300 motion-reduce:transition-none",
                    isActive
                      ? "scale-105 ring-2 ring-brand-border/60 ring-offset-1 ring-offset-background"
                      : "opacity-75 hover:scale-105 hover:opacity-100",
                  )}
                >
                  <ProviderLogo provider={provider.id} size={26} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function DeveloperPanel() {
  return (
    <div className="flex h-full flex-col rounded-xl border border-border/50 bg-card/50 p-4 backdrop-blur-sm sm:p-5">
      <div className="flex items-start gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-subtle text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
          <GitBranch className="size-3.5" aria-hidden />
        </span>
        <div>
          <p className="text-sm font-semibold tracking-tight text-foreground">
            Switch models in one line
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Change the{" "}
            <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
              model
            </code>{" "}
            string — same SDK, any provider.
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {ENDPOINTS.map(({ label, active }) => (
          <span
            key={label}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium",
              active
                ? "border border-brand-border/40 bg-brand-subtle/50 text-brand-strong dark:text-brand"
                : "border border-border/40 bg-muted/30 text-muted-foreground",
            )}
          >
            {active ? (
              <span className="size-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
            ) : null}
            {label}
          </span>
        ))}
      </div>

      <div className="mt-3 min-h-0 flex-1">
        <CodeBlock code={MODEL_SWITCH_EXAMPLE} language="typescript" />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Replace{" "}
        <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
          model
        </code>{" "}
        with any supported model (for example{" "}
        <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
          gpt-4o-mini
        </code>
        ,{" "}
        <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
          claude-sonnet-4
        </code>
        ,{" "}
        <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
          gemini-2.0-flash
        </code>
        ) or use{" "}
        <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
          model: &quot;auto&quot;
        </code>{" "}
        to let Axion choose the best model automatically.
      </p>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-border/40 pt-4">
        {COMPAT_ITEMS.map((item) => (
          <li
            key={item}
            className="flex items-center gap-1.5 text-[11px] text-muted-foreground"
          >
            <Check
              className="size-3 shrink-0 text-brand-strong/90 dark:text-brand/90"
              aria-hidden
            />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LandingProviders() {
  const [activeProvider, setActiveProvider] = useState<string | null>(null);

  return (
    <section
      id={LANDING_ANCHORS.routing}
      className="landing-section scroll-mt-20 py-14 sm:py-20"
      aria-labelledby="providers-heading"
    >
      <div className="landing-container">
        <LandingReveal>
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              <Route className="size-3.5" aria-hidden />
              Multi Model routing
            </p>
            <h2
              id="providers-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Any model{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                One endpoint
              </span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Connect proprietary and open-source AI models through a single
              OpenAI-compatible API. Axion intelligently routes every request,
              No SDK rewrites, No vendor lock-in.
            </p>
          </div>
        </LandingReveal>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(360px,480px)] lg:items-start xl:grid-cols-[minmax(0,1fr)_520px] xl:gap-6">
          <div className="flex min-w-0 flex-col gap-4">
            <LandingReveal delay={60}>
              <RoutingFlow
                activeId={activeProvider}
                onHover={setActiveProvider}
                onLeave={() => setActiveProvider(null)}
              />
            </LandingReveal>

            <LandingReveal delay={100}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Supported providers
                </p>
                <span className="hidden items-center gap-1 text-[11px] text-muted-foreground sm:inline-flex">
                  <Sparkles className="size-3 text-brand-strong/70 dark:text-brand/70" />
                  Hover to highlight
                </span>
              </div>
            </LandingReveal>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              {PROVIDER_SHOWCASE.map((provider, index) => (
                <LandingReveal key={provider.id} delay={120 + index * 30}>
                  <ProviderTile
                    provider={provider}
                    active={activeProvider === provider.id}
                    onHover={() => setActiveProvider(provider.id)}
                    onLeave={() => setActiveProvider(null)}
                  />
                </LandingReveal>
              ))}
            </div>
          </div>

          <LandingReveal delay={140} className="lg:sticky lg:top-24">
            <DeveloperPanel />
          </LandingReveal>
        </div>

        <LandingReveal delay={180}>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 lg:justify-start">
            <a
              href="/docs"
              className="group inline-flex items-center gap-2 text-sm font-medium text-brand-strong transition-colors hover:text-brand dark:text-brand"
            >
              Explore routing policies
              <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
            <a
              href="#governance"
              className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Full governance details
              <ArrowRight className="size-3.5" />
            </a>
          </div>
        </LandingReveal>

        <LandingReveal delay={200} className="mt-10">
          <div className="rounded-2xl border border-brand-border/40 bg-brand-subtle/15 p-5 backdrop-blur-sm sm:p-6">
            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
                  <GitBranch className="size-3.5" aria-hidden />
                  Intelligent Routing
                </p>
                <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                  Let Axion pick the right model
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Set{" "}
                  <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[11px] text-foreground/90">
                    model: &quot;auto&quot;
                  </code>{" "}
                  and tag requests with{" "}
                  <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[11px] text-foreground/90">
                    metadata.feature
                  </code>
                  . Axion&apos;s Feature Routing Policies automatically select
                  the best provider and model for every request based on your
                  requirements.
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {INTELLIGENT_ROUTING_RULES.map((rule) => (
                    <div
                      key={rule.label}
                      className="rounded-lg border border-border/50 bg-background/60 px-3 py-2.5"
                    >
                      <p className="text-xs font-semibold text-foreground">
                        {rule.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                        {rule.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="min-w-0 overflow-hidden rounded-xl border border-border/60 bg-card/60">
                <div className="border-b border-border/50 bg-muted/25 px-3 py-2">
                  <p className="font-mono text-[10px] text-muted-foreground">
                    auto routing · metadata.feature
                  </p>
                </div>
                <div className="p-1">
                  <CodeBlock
                    code={INTELLIGENT_ROUTING_EXAMPLE}
                    language="typescript"
                  />
                </div>
                <p className="border-t border-border/50 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
                    model: &quot;auto&quot;
                  </code>{" "}
                  lets Axion select the best provider and model using your
                  Feature Routing Policy. The{" "}
                  <code className="rounded bg-muted/60 px-1 py-0.5 font-mono text-[10px] text-foreground/90">
                    feature
                  </code>{" "}
                  tag identifies which routing policy to apply.
                </p>
              </div>
            </div>
          </div>
        </LandingReveal>

        <LandingReveal delay={220} className="mt-10">
          <div className="rounded-2xl border border-border/60 bg-card/50 p-5 backdrop-blur-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-2xl">
                <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
                  <ShieldCheck className="size-3.5" aria-hidden />
                  Reliability
                </p>
                <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                  Built for production reliability
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Every request is protected with automatic retries, intelligent
                  fallbacks, timeouts, circuit breakers, and rate limiting built
                  into the gateway, not your application.
                </p>
              </div>
            </div>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              {RELIABILITY_FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.label}
                    className="group axion-card rounded-xl border border-border/50 bg-background/60 p-4 transition-all hover:border-brand-border/45"
                  >
                    <span className="flex size-8 items-center justify-center rounded-lg bg-brand-subtle/60 text-brand-strong ring-1 ring-brand-border/30 transition-transform duration-300 group-hover:scale-105 dark:text-brand">
                      <Icon className="size-3.5" aria-hidden />
                    </span>
                    <p className="mt-3 text-sm font-semibold tracking-tight text-foreground">
                      {feature.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </LandingReveal>
      </div>
    </section>
  );
}
