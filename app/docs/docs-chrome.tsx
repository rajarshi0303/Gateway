import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";

import { AxionLogo, AxionLogoImage } from "@/components/axion-logo";
import { DOC_PAGES, getPageSection } from "./docs-pages";

export function DocsPageChrome({ active }: { active: string }) {
  const page = DOC_PAGES.find((p) => p.id === active);
  const section = page ? getPageSection(page.id) : undefined;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
      >
        <Link
          href="/docs"
          className="font-medium transition-colors hover:text-foreground"
        >
          Docs
        </Link>
        {section ? (
          <>
            <ChevronRight className="size-3.5 shrink-0 opacity-50" aria-hidden />
            <span className="text-muted-foreground/80">{section.label}</span>
          </>
        ) : null}
        {page ? (
          <>
            <ChevronRight className="size-3.5 shrink-0 opacity-50" aria-hidden />
            <span className="font-medium text-foreground">{page.label}</span>
          </>
        ) : null}
      </nav>
      <Link
        href="/dashboard"
        className="group inline-flex w-fit items-center gap-1.5 rounded-full border border-border/80 bg-card/80 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-sm transition-all hover:border-brand-border/60 hover:bg-brand-subtle/40 hover:text-brand-strong"
      >
        Open dashboard
        <ExternalLink
          className="size-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          aria-hidden
        />
      </Link>
    </div>
  );
}

export function DocsQuickstartHero() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-brand-border/30 bg-gradient-to-br from-brand-subtle/50 via-card to-card p-6 shadow-sm sm:p-8">
      <div
        className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand/10 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-12 -left-12 size-40 rounded-full bg-brand-strong/5 blur-3xl"
        aria-hidden
      />
      <div className="relative flex items-center gap-3">
        <AxionLogoImage size={40} />
        <AxionLogo size="sm" className="uppercase tracking-widest" />
      </div>
      <h2 className="relative mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        Ship AI features without rebuilding infrastructure
      </h2>
      <p className="relative mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
        A drop-in proxy for OpenAI&apos;s{" "}
        <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[13px] text-foreground">
          chat/completions
        </code>{" "}
        and{" "}
        <code className="rounded-md bg-muted/80 px-1.5 py-0.5 font-mono text-[13px] text-foreground">
          responses
        </code>{" "}
        endpoints. Point the official SDK at your Axion URL — get logging,
        cost tracking, guardrails, and multi-provider routing without changing
        your application code.
      </p>
    </div>
  );
}
