"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  GitBranch,
  Route,
  Shield,
  ShieldCheck,
  Zap,
} from "lucide-react";

import {
  GOVERNANCE_FEATURES,
  LANDING_ANCHORS,
  SHOWCASE_METADATA_TAGS,
} from "@/components/landing/landing-data";
import { LandingReveal } from "@/components/landing/landing-reveal";
import { cn } from "@/lib/utils";

function PanelCard({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-background/60 p-4 backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}

function PanelLabel({
  title,
  hint,
  badge,
}: {
  title: string;
  hint?: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <div>
        <p className="text-xs font-semibold text-foreground">{title}</p>
        {hint ? (
          <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>
        ) : null}
      </div>
      {badge}
    </div>
  );
}

function StatusBadge({
  label,
  tone,
}: {
  label: string;
  tone: "ok" | "warn" | "error" | "neutral" | "brand";
}) {
  const styles = {
    ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    warn: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
    error: "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400",
    neutral: "border-border/60 bg-muted/40 text-muted-foreground",
    brand: "border-brand-border/40 bg-brand-subtle/40 text-brand-strong dark:text-brand",
  } as const;

  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-[10px] font-medium",
        styles[tone],
      )}
    >
      {label}
    </span>
  );
}

function MetadataChips() {
  return (
    <div className="flex flex-wrap gap-1.5">
      {SHOWCASE_METADATA_TAGS.filter((tag) => tag.key !== "customer_user_id").map(
        (tag) => (
          <span
            key={tag.key}
            className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
          >
            <span className="text-foreground/70">{tag.key}</span>
            <span className="text-muted-foreground/50">=</span>
            <span>{tag.value}</span>
          </span>
        ),
      )}
    </div>
  );
}

function CapabilityList({ items }: { items: readonly string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li
          key={item}
          className="inline-flex items-center gap-1.5 rounded-full border border-border/50 bg-muted/20 px-2.5 py-1 text-[11px] text-muted-foreground"
        >
          <Check className="size-3 shrink-0 text-brand-strong dark:text-brand" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function RoutingPanel() {
  const active = GOVERNANCE_FEATURES.find((f) => f.id === "routing")!;

  return (
    <div className="flex h-full flex-col gap-4">
      <CapabilityList items={active.bullets} />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border/50 bg-muted/20 px-3 py-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-background/80 px-2 py-1 font-mono text-[10px] text-foreground">
          model: <span className="text-brand-strong dark:text-brand">&quot;auto&quot;</span>
        </span>
        <MetadataChips />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Active policies", value: "8", icon: GitBranch },
          { label: "Routed today", value: "12.4k", icon: Route },
          { label: "Fallback rate", value: "0.4%", icon: Zap },
        ].map((item) => (
          <PanelCard key={item.label} className="flex items-center gap-3 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-subtle/60 text-brand-strong ring-1 ring-brand-border/30 dark:text-brand">
              <item.icon className="size-3.5" aria-hidden />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-foreground">
                {item.value}
              </p>
            </div>
          </PanelCard>
        ))}
      </div>

      <div className="grid flex-1 gap-3 lg:grid-cols-2">
        <PanelCard>
          <PanelLabel title="Routing policy" hint="Matched on metadata.feature" />
          <div className="space-y-2 font-mono text-[11px]">
            <div className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
              <span className="text-muted-foreground">if</span>{" "}
              <span className="text-foreground">feature = support-bot</span>
            </div>
            <div className="ml-3 space-y-1.5 border-l-2 border-brand/30 pl-3">
              <p className="text-foreground">goal: cost</p>
              <p className="text-foreground/90">cap: 8,000 input tokens</p>
              <p className="text-foreground/90">required: tool_call</p>
              <p className="text-foreground/80">prefer: gpt-4o-mini, claude-haiku</p>
            </div>
          </div>
        </PanelCard>

        <PanelCard className="border-brand-border/30 bg-brand-subtle/10">
          <PanelLabel
            title="Routing decision"
            hint="Returned on every gateway response"
            badge={<StatusBadge label="Matched" tone="brand" />}
          />
          <div className="space-y-2">
            {[
              { key: "Selected model", value: "gpt-4o-mini" },
              { key: "Provider", value: "OpenAI" },
              { key: "Rule", value: "support-bot · cost" },
              { key: "Reason", value: "Lowest cost within token cap" },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between rounded-lg border border-border/50 bg-background/60 px-3 py-2 text-[11px]"
              >
                <span className="text-muted-foreground">{row.key}</span>
                <span className="font-medium text-foreground">{row.value}</span>
              </div>
            ))}
          </div>
        </PanelCard>
      </div>
    </div>
  );
}

function GuardrailsPanel() {
  const active = GOVERNANCE_FEATURES.find((f) => f.id === "guardrails")!;

  const rules = [
    { rule: "PII detection", count: 3, status: "blocked" as const, pct: 100 },
    { rule: "Prompt injection", count: 1, status: "blocked" as const, pct: 100 },
    { rule: "Keyword: SSN", count: 2, status: "flagged" as const, pct: 67 },
    { rule: "Content moderation", count: 0, status: "ok" as const, pct: 0 },
    { rule: "Max input tokens", count: 4, status: "blocked" as const, pct: 100 },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      <CapabilityList items={active.bullets} />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Blocked today", value: "8", tone: "error" as const },
          { label: "Flagged", value: "2", tone: "warn" as const },
          { label: "Pass rate", value: "99.6%", tone: "ok" as const },
        ].map((item) => (
          <PanelCard key={item.label}>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {item.label}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-2xl font-semibold tabular-nums text-foreground">
                {item.value}
              </p>
              <StatusBadge label="Last 24h" tone={item.tone} />
            </div>
          </PanelCard>
        ))}
      </div>

      <PanelCard className="flex-1">
        <PanelLabel
          title="Policy violations"
          hint="Full audit log for every blocked or flagged request"
          badge={<StatusBadge label="Policy simulator available" tone="neutral" />}
        />
        <div className="space-y-2">
          {rules.map((item) => (
            <div
              key={item.rule}
              className="rounded-lg border border-border/50 bg-muted/10 px-3 py-2.5 transition-colors hover:bg-muted/20"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Shield
                    className={cn(
                      "size-3.5 shrink-0",
                      item.status === "blocked"
                        ? "text-red-600 dark:text-red-400"
                        : item.status === "flagged"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-emerald-600 dark:text-emerald-400",
                    )}
                  />
                  <span className="text-[11px] font-medium text-foreground">
                    {item.rule}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {item.count > 0 ? (
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {item.count} today
                    </span>
                  ) : null}
                  <StatusBadge
                    label={
                      item.status === "ok"
                        ? "Clear"
                        : item.status === "blocked"
                          ? "Blocked"
                          : "Flagged"
                    }
                    tone={
                      item.status === "ok"
                        ? "ok"
                        : item.status === "blocked"
                          ? "error"
                          : "warn"
                    }
                  />
                </div>
              </div>
              {item.count > 0 ? (
                <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted/60">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      item.status === "blocked"
                        ? "bg-red-500/70"
                        : "bg-amber-500/70",
                    )}
                    style={{ width: `${Math.max(item.pct, 8)}%` }}
                  />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </PanelCard>

      <PanelCard className="bg-muted/15">
        <div className="flex items-center gap-2">
          <ShieldCheck className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <p className="text-[11px] text-muted-foreground">
            Violations logged with request ID, rule name, and optional payload — reviewable in the dashboard.
          </p>
        </div>
      </PanelCard>
    </div>
  );
}

function HallucinationPanel() {
  const active = GOVERNANCE_FEATURES.find((f) => f.id === "hallucination")!;

  const scoreBands = [
    { label: "High confidence", range: "80–100", count: 892, tone: "ok" as const },
    { label: "Medium", range: "50–79", count: 104, tone: "warn" as const },
    { label: "Low / flagged", range: "0–49", count: 12, tone: "error" as const },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      <CapabilityList items={active.bullets} />

      <div className="grid gap-4 lg:grid-cols-5">
        <PanelCard className="flex flex-col items-center justify-center border-brand-border/30 bg-brand-subtle/10 lg:col-span-2">
          <div className="relative flex size-28 items-center justify-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="5" className="text-border/60" />
              <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={`${72 * 2.64} 264`}
                className="text-amber-500"
              />
            </svg>
            <div className="text-center">
              <p className="text-3xl font-semibold tabular-nums text-foreground">72</p>
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Confidence
              </p>
            </div>
          </div>
          <StatusBadge label="Below threshold · flagged" tone="warn" />
          <p className="mt-3 text-center text-[11px] text-muted-foreground">
            Sampled async · 10% of production responses
          </p>
        </PanelCard>

        <PanelCard className="lg:col-span-3">
          <PanelLabel title="Score distribution" hint="Last 7 days · sampled requests" />
          <div className="space-y-2">
            {scoreBands.map((band) => (
              <div
                key={band.label}
                className="flex items-center gap-3 rounded-lg border border-border/50 bg-muted/10 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium text-foreground">{band.label}</p>
                  <p className="text-[10px] text-muted-foreground">{band.range}</p>
                </div>
                <span className="text-sm font-semibold tabular-nums text-foreground">
                  {band.count}
                </span>
                <StatusBadge
                  label={band.tone === "ok" ? "Pass" : band.tone === "warn" ? "Review" : "Flag"}
                  tone={band.tone}
                />
              </div>
            ))}
          </div>
        </PanelCard>
      </div>

      <PanelCard className="flex-1 border-amber-500/25 bg-amber-500/5">
        <PanelLabel
          title="Flagged response"
          hint="req_8f2a · claude-sonnet-4 · support-bot"
          badge={<StatusBadge label="Unsupported claim" tone="warn" />}
        />
        <div className="rounded-lg border border-border/60 bg-background/70 px-3 py-2.5">
          <p className="text-[11px] leading-relaxed text-foreground/90">
            &quot;Your plan includes unlimited API calls and a dedicated account manager.&quot;
          </p>
        </div>
        <div className="mt-3 flex items-start gap-2">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Response cited benefits not present in the provided context or policy documents.
            Logged to request history and contributes to AI Quality Score.
          </p>
        </div>
      </PanelCard>

      <div className="grid gap-3 sm:grid-cols-2">
        <PanelCard className="py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Action taken
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">Flagged for review</p>
        </PanelCard>
        <PanelCard className="py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Quality score impact
          </p>
          <p className="mt-1 text-sm font-medium text-foreground">−3 trustworthiness pts</p>
        </PanelCard>
      </div>
    </div>
  );
}

const GOVERNANCE_PANELS = {
  routing: RoutingPanel,
  guardrails: GuardrailsPanel,
  hallucination: HallucinationPanel,
} as const;

function GovernanceTabNav({
  activeId,
  onSelect,
}: {
  activeId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div
      className="-mx-1 flex flex-wrap justify-center gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-none sm:overflow-visible"
      role="tablist"
      aria-label="Governance capabilities"
    >
      {GOVERNANCE_FEATURES.map((feature) => {
        const isActive = activeId === feature.id;
        const Icon = feature.icon;
        return (
          <button
            key={feature.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(feature.id)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
              isActive
                ? "border-brand-border/60 bg-brand-subtle/40 text-foreground shadow-[0_0_16px_-8px_var(--brand-glow)]"
                : "border-border/50 bg-card/50 text-muted-foreground hover:border-brand-border/40 hover:text-foreground",
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden />
            {feature.title}
          </button>
        );
      })}
    </div>
  );
}

function GovernanceChrome({
  feature,
  children,
}: {
  feature: (typeof GOVERNANCE_FEATURES)[number];
  children: React.ReactNode;
}) {
  return (
    <div className="axion-shimmer-top overflow-hidden rounded-2xl border border-border/70 bg-card/80 shadow-xl shadow-brand-glow/10">
      <div className="flex items-center gap-2 border-b border-border/60 bg-muted/30 px-4 py-3">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-red-400/80" />
          <span className="size-2.5 rounded-full bg-amber-400/80" />
          <span className="size-2.5 rounded-full bg-emerald-400/80" />
        </div>
        <span className="ml-2 truncate font-mono text-[11px] text-muted-foreground">
          app.axion.dev/governance
        </span>
      </div>
      <div className="border-b border-border/50 bg-muted/15 px-4 py-3 sm:px-5">
        <p className="text-sm font-semibold text-foreground">{feature.title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
          {feature.description}
        </p>
      </div>
      <div className="flex min-h-88 flex-col p-4 sm:min-h-96 sm:p-5">
        {children}
      </div>
    </div>
  );
}

export function LandingGovernanceSafety() {
  const [activeId, setActiveId] = useState(GOVERNANCE_FEATURES[0].id);
  const active = GOVERNANCE_FEATURES.find((f) => f.id === activeId)!;
  const ActivePanel = GOVERNANCE_PANELS[activeId as keyof typeof GOVERNANCE_PANELS];

  return (
    <section
      id={LANDING_ANCHORS.governance}
      className="landing-section scroll-mt-20 border-y border-border/50 bg-card/20 py-14 sm:py-20"
      aria-labelledby="governance-heading"
    >
      <div className="landing-container">
        <LandingReveal>
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-strong dark:text-brand">
              <Shield className="size-3.5" aria-hidden />
              Governance &amp; Safety
            </p>
            <h2
              id="governance-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              Control how AI{" "}
              <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
                behaves in production
              </span>
            </h2>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg sm:leading-8">
              Intelligent routing rules, guardrails, and hallucination detection
              — policy-gated at the gateway, not bolted on after the fact.
            </p>
          </div>
        </LandingReveal>

        <LandingReveal delay={80} className="mt-10">
          <GovernanceTabNav activeId={activeId} onSelect={setActiveId} />
        </LandingReveal>

        <LandingReveal delay={120} className="mt-4">
          <GovernanceChrome feature={active}>
            <div
              key={activeId}
              className="flex flex-1 flex-col animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none"
            >
              <ActivePanel />
            </div>
          </GovernanceChrome>
        </LandingReveal>
      </div>
    </section>
  );
}
