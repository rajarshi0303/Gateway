import { cn } from "@/lib/utils";

/**
 * Shared dashboard surface language.
 * Use these instead of ad-hoc bg-card / border / shadow mixes so every
 * page sits on the same premium, easy-on-the-eyes layer stack.
 */

/** Elevated panel that sits on the page canvas (tables, sections, cards). */
export const DASHBOARD_SURFACE_CLASS =
  "dashboard-surface rounded-xl border border-border/50 bg-card text-card-foreground shadow-sm";

/** Soft empty / dashed placeholder surface. */
export const DASHBOARD_SURFACE_MUTED_CLASS =
  "rounded-xl border border-dashed border-border/60 bg-muted/20 text-muted-foreground";

/** Nested inset well inside a surface (forms, code, secondary blocks). */
export const DASHBOARD_SURFACE_INSET_CLASS =
  "rounded-lg border border-border/45 bg-muted/25";

/** Compact KPI / metric card shell. */
export const DASHBOARD_SURFACE_METRIC_CLASS = cn(
  "axion-card h-full gap-0 rounded-xl border border-border/50 bg-card py-0 shadow-sm",
);

type DashboardSurfaceProps = {
  children: React.ReactNode;
  className?: string;
  /** Softer dashed empty-state variant. */
  variant?: "default" | "muted" | "inset";
};

export function DashboardSurface({
  children,
  className,
  variant = "default",
}: DashboardSurfaceProps) {
  return (
    <div
      className={cn(
        variant === "muted"
          ? DASHBOARD_SURFACE_MUTED_CLASS
          : variant === "inset"
            ? DASHBOARD_SURFACE_INSET_CLASS
            : DASHBOARD_SURFACE_CLASS,
        className,
      )}
    >
      {children}
    </div>
  );
}
