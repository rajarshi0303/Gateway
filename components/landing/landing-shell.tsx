import type { ReactNode } from "react";

export function LandingShell({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col bg-linear-to-br from-background via-brand-subtle/20 to-background font-sans dark:from-background dark:via-brand-subtle/10 dark:to-background">
      {/* Fixed backdrop — keeps overflow off the document scroll chain so sticky header works */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
        <div className="absolute -top-48 -right-48 h-[560px] w-[560px] rounded-full bg-brand/15 blur-3xl dark:bg-brand/10" />
        <div className="absolute -bottom-48 -left-48 h-[560px] w-[560px] rounded-full bg-primary/12 blur-3xl dark:bg-primary/8" />
        <div className="absolute top-1/3 left-1/2 h-px w-[min(100%,52rem)] -translate-x-1/2 bg-linear-to-r from-transparent via-brand/30 to-transparent" />
        <div className="axion-grid absolute inset-0" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,oklch(0.14_0.025_258/4%)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_35%,oklch(0.05_0.022_258/72%)_100%)]" />
      </div>

      {children}
    </div>
  );
}
