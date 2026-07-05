"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";

import { LandingThreeLayerDiagram } from "@/components/landing/landing-three-layer-diagram";
import {
  LANDING_ANCHORS,
  PLATFORM_LAYERS,
  THREE_LAYER_USE_CASES,
  type PlatformLayer,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

function LayerStatusBadge({ status }: { status: PlatformLayer["status"] }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
        status === "live"
          ? "border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "border border-border/70 bg-muted/50 text-muted-foreground",
      )}
    >
      {status === "live" ? "Live" : "Coming soon"}
    </span>
  );
}

function PlatformFlow({
  activeId,
  onSelect,
}: {
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="relative mx-auto hidden max-w-3xl lg:block" aria-hidden>
      <div className="absolute inset-x-8 top-1/2 h-px -translate-y-1/2 bg-border/60" />
      <div className="relative flex items-center justify-center gap-3">
        {PLATFORM_LAYERS.map((layer, index) => {
          const isActive = activeId === layer.id;
          return (
            <div key={layer.id} className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onSelect(layer.id)}
                className={cn(
                  "group flex items-center gap-2.5 rounded-full border px-4 py-2 transition-all duration-300",
                  isActive
                    ? "border-brand-border/60 bg-brand-subtle/40 shadow-[0_0_20px_-8px_var(--brand-glow)]"
                    : "border-border/50 bg-card/80 hover:border-brand-border/40",
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[10px] font-semibold tabular-nums transition-colors",
                    isActive
                      ? "text-brand-strong dark:text-brand"
                      : "text-muted-foreground group-hover:text-foreground/80",
                  )}
                >
                  0{index + 1}
                </span>
                <span
                  className={cn(
                    "text-xs font-medium transition-colors",
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground group-hover:text-foreground",
                  )}
                >
                  {layer.title}
                </span>
              </button>
              {index < PLATFORM_LAYERS.length - 1 ? (
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground/40" />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LayerCard({
  layer,
  index,
  isActive,
  onSelect,
}: {
  layer: PlatformLayer;
  index: number;
  isActive: boolean;
  onSelect: () => void;
}) {
  const Icon = layer.icon;
  const exploreHref =
    layer.id === "gateway"
      ? `#${LANDING_ANCHORS.routing}`
      : `#${layer.anchor}`;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onMouseEnter={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "group axion-card relative flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-card/70 p-6 text-left backdrop-blur-sm transition-all duration-300 motion-reduce:transition-none sm:p-7",
        isActive
          ? "border-brand-border/60 bg-card/90 shadow-[0_0_40px_-12px_var(--brand-glow)]"
          : "border-border/50 hover:border-brand-border/45 hover:bg-card/85",
        layer.status === "roadmap" && "border-dashed",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand-border/60 to-transparent transition-opacity duration-300",
          isActive ? "opacity-100" : "opacity-0 group-hover:opacity-60",
        )}
        aria-hidden
      />

      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 transition-all duration-300 group-hover:scale-105",
            isActive
              ? "bg-brand-subtle text-brand-strong ring-brand-border/40 dark:text-brand"
              : "bg-muted/40 text-muted-foreground ring-border/50 group-hover:text-brand-strong dark:group-hover:text-brand",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        <div className="flex items-center gap-2">
          <LayerStatusBadge status={layer.status} />
          <span className="font-mono text-[11px] font-medium tabular-nums text-muted-foreground/70">
            0{index + 1}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          {layer.title}
        </p>
        <h3 className="mt-2 text-lg font-semibold tracking-tight text-foreground sm:text-xl">
          {layer.headline}
        </h3>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
          {layer.description}
        </p>

        <ul className="mt-5 space-y-2.5 border-t border-border/50 pt-5">
          {layer.bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex items-start gap-2.5 text-sm text-muted-foreground"
            >
              <span
                className={cn(
                  "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full transition-colors duration-300",
                  isActive
                    ? "bg-brand-subtle text-brand-strong dark:text-brand"
                    : "bg-muted/60 text-muted-foreground group-hover:bg-brand-subtle/60 group-hover:text-brand-strong dark:group-hover:text-brand",
                )}
              >
                <Check className="size-2.5 stroke-3" aria-hidden />
              </span>
              <span className="leading-snug">{bullet}</span>
            </li>
          ))}
        </ul>

        <Link
          href={exploreHref}
          onClick={(event) => event.stopPropagation()}
          className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-brand-strong transition-colors hover:text-brand dark:text-brand"
        >
          Explore
          <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}

export function LandingPlatformVision() {
  const [activeId, setActiveId] = useState(PLATFORM_LAYERS[0].id);

  return (
    <section
      id={LANDING_ANCHORS.platform}
      className="landing-section relative scroll-mt-20 overflow-hidden py-16 sm:py-24"
      aria-labelledby="platform-vision-heading"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,var(--brand-subtle),transparent)] opacity-60 dark:opacity-40"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,var(--border)_1px,transparent_1px),linear-gradient(to_bottom,var(--border)_1px,transparent_1px)] bg-size-[4rem_4rem] mask-[radial-gradient(ellipse_60%_50%_at_50%_50%,black_20%,transparent_100%)] opacity-[0.35]"
        aria-hidden
      />

      <div className="relative landing-container">
        <LandingReveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              The platform
            </p>
            <h2
              id="platform-vision-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-tight"
            >
              Three layers.{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                One AI stack.
              </span>
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Your app sends one request to Axion. It chooses the model, injects
              the right context, and orchestrates tools — brain, memory, and
              hands in a single control plane.
            </p>
          </div>
        </LandingReveal>

        <LandingReveal delay={60} className="mt-10 flex justify-center">
          <LandingThreeLayerDiagram />
        </LandingReveal>

        <LandingReveal delay={100} className="mt-10">
          <div className="grid gap-4 md:grid-cols-3">
            {THREE_LAYER_USE_CASES.map((useCase) => {
              const layer = PLATFORM_LAYERS.find((l) => l.id === useCase.layerId)!;
              return (
                <div
                  key={useCase.layerId}
                  className="rounded-xl border border-border/60 bg-card/50 p-5 backdrop-blur-sm"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
                    {layer.title}
                  </p>
                  <p className="mt-2 text-sm font-semibold text-foreground">
                    {useCase.question}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {useCase.example}
                  </p>
                  <p className="mt-3 border-t border-border/50 pt-3 text-xs leading-relaxed text-foreground/80">
                    {useCase.outcome}
                  </p>
                </div>
              );
            })}
          </div>
        </LandingReveal>

        <LandingReveal delay={140} className="mt-12 hidden lg:block">
          <PlatformFlow activeId={activeId} onSelect={setActiveId} />
        </LandingReveal>

        <div className="mt-10 grid gap-5 lg:mt-12 lg:grid-cols-3 lg:gap-6">
          {PLATFORM_LAYERS.map((layer, index) => (
            <LandingReveal key={layer.id} delay={160 + index * 70}>
              <LayerCard
                layer={layer}
                index={index}
                isActive={activeId === layer.id}
                onSelect={() => setActiveId(layer.id)}
              />
            </LandingReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
