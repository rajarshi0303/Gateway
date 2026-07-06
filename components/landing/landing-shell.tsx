import type { ReactNode } from "react";

export function LandingShell({ children }: { children: ReactNode }) {
  return (
    <div className="landing-shell relative flex min-h-screen flex-col font-sans">
      {/* Fixed backdrop — keeps overflow off the document scroll chain so sticky header works */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
        <div className="landing-backdrop-beam" />
        <div className="landing-backdrop-orb -top-40 -right-32 size-[36rem] bg-brand/14 dark:bg-brand/10" />
        <div className="landing-backdrop-orb -bottom-56 -left-40 size-[32rem] bg-primary/10 dark:bg-primary/7" />
        <div className="landing-backdrop-orb top-[38%] right-[8%] size-64 bg-brand/8 opacity-60 dark:bg-brand/6" />
        <div className="landing-backdrop-vignette" />
      </div>

      {children}
    </div>
  );
}
