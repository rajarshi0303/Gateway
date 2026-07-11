import { cn } from "@/lib/utils";

export type DashboardPageWidth = "form" | "content" | "wide" | "full";

const WIDTH_CLASS: Record<DashboardPageWidth, string> = {
  /** Settings / dense forms — stay readable, not stretched. */
  form: "max-w-5xl",
  /** Cards & mid-density pages (team, account, provider keys). */
  content: "max-w-6xl",
  /** Tables with side panels (API keys). */
  wide: "max-w-7xl",
  /** Analytics, logs, playground — use the full main pane. */
  full: "max-w-none",
};

export const DASHBOARD_PAGE_PAD_CLASS = "px-6 py-8";

/** Tighter frame for tool-heavy pages (playground, request logs). */
export const DASHBOARD_PAGE_PAD_COMPACT_CLASS = "px-6 py-4";

type DashboardPageFrameProps = {
  children: React.ReactNode;
  width?: DashboardPageWidth;
  className?: string;
  /** Extra gap between sections (default gap-8). */
  gap?: "md" | "lg";
  /** `compact` trims horizontal + vertical page padding. */
  density?: "default" | "compact";
};

/**
 * Canonical scroll-body content frame for dashboard pages.
 * Keeps width, padding, and vertical rhythm consistent across features.
 */
export function DashboardPageFrame({
  children,
  width = "full",
  className,
  gap = "md",
  density = "default",
}: DashboardPageFrameProps) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full flex-1 flex-col",
        WIDTH_CLASS[width],
        density === "compact"
          ? DASHBOARD_PAGE_PAD_COMPACT_CLASS
          : DASHBOARD_PAGE_PAD_CLASS,
        gap === "lg" ? "gap-10" : density === "compact" ? "gap-4" : "gap-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

type DashboardPageProps = {
  children: React.ReactNode;
  className?: string;
};

/** Full-height page column — use as the outer `<main>` wrapper. */
export function DashboardPage({ children, className }: DashboardPageProps) {
  return (
    <main
      className={cn(
        "flex h-full min-h-0 w-full flex-1 flex-col",
        className,
      )}
    >
      {children}
    </main>
  );
}

/** Scrollable region under sticky chrome (headers / toolbars). */
export function DashboardPageBody({
  children,
  className,
}: DashboardPageProps) {
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto", className)}>
      {children}
    </div>
  );
}




