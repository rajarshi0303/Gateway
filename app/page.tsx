import Link from "next/link";
import { SignUpButton, Show } from "@clerk/nextjs";

import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-linear-to-br from-background via-brand-subtle/20 to-background font-sans dark:from-background dark:via-brand-subtle/10 dark:to-background">
      {/* Ambient glow */}
      <div className="pointer-events-none absolute -top-48 -right-48 h-[560px] w-[560px] rounded-full bg-brand/15 blur-3xl dark:bg-brand/10" />
      <div className="pointer-events-none absolute -bottom-48 -left-48 h-[560px] w-[560px] rounded-full bg-primary/12 blur-3xl dark:bg-primary/8" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-px w-[min(100%,52rem)] -translate-x-1/2 -translate-y-1/2 bg-linear-to-r from-transparent via-brand/30 to-transparent" />

      <div className="axion-grid pointer-events-none absolute inset-0" />

      {/* Vignette */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,oklch(0.16_0.02_250/4%)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_35%,oklch(0_0_0/45%)_100%)]" />

      <div className="relative z-10">
        <SiteHeader variant="marketing" />
      </div>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-8 text-center sm:px-16">
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand-border/70 bg-card/80 px-4 py-1.5 text-xs font-medium text-brand-strong shadow-sm shadow-brand-glow/20 backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
          </span>
          Launching soon
        </span>

        <h1 className="max-w-3xl bg-linear-to-b from-foreground via-foreground/90 to-brand bg-clip-text text-5xl font-semibold leading-[1.05] tracking-tight text-transparent sm:text-7xl">
          Axion
        </h1>

        <p className="mt-4 max-w-2xl text-xl font-medium tracking-tight text-foreground/90 sm:text-2xl">
          AI Infrastructure for{" "}
          <span className="bg-linear-to-r from-brand to-primary bg-clip-text text-transparent">
            Modern Applications
          </span>
        </p>

        <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
          Route, govern, and observe every AI model your team uses — through one
          unified platform built for production. Something powerful is on the way.
        </p>

        <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
          <Show when="signed-out">
            <SignUpButton forceRedirectUrl="/dashboard">
              <button className="h-12 rounded-full bg-linear-to-r from-brand to-primary px-7 text-sm font-medium text-primary-foreground shadow-lg shadow-brand-glow/35 transition-all hover:brightness-110 hover:shadow-brand-glow/50">
                Get early access
              </button>
            </SignUpButton>
          </Show>
          <Show when="signed-in">
            <Link
              href="/dashboard"
              className="flex h-12 items-center justify-center rounded-full bg-linear-to-r from-brand to-primary px-7 text-sm font-medium text-primary-foreground shadow-lg shadow-brand-glow/35 transition-all hover:brightness-110 hover:shadow-brand-glow/50"
            >
              Go to Dashboard
            </Link>
          </Show>
          <Link
            href="/docs"
            className="flex h-12 items-center justify-center rounded-full border border-brand-border/60 bg-card/60 px-7 text-sm font-medium text-foreground backdrop-blur-sm transition-all hover:border-brand-border hover:bg-brand-subtle/40"
          >
            Read the docs
          </Link>
        </div>
      </main>

      <footer className="relative z-10 px-8 py-6 text-center text-xs text-muted-foreground sm:px-16">
        &copy; {new Date().getFullYear()}{" "}
        <span className="font-medium text-brand-strong">Axion</span>. All rights
        reserved.
      </footer>
    </div>
  );
}
