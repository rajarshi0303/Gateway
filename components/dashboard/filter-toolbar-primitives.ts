export type DashboardToolbarVariant = "standalone" | "group-top" | "group-bottom";

/** Shared flat toolbar surface — no gradient so stacked rows read as one block. */
export const DASHBOARD_TOOLBAR_SURFACE_CLASS =
  "bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/85";

const TOOLBAR_VARIANT_CLASS: Record<DashboardToolbarVariant, string> = {
  standalone: "relative shrink-0 border-b border-border/60",
  "group-top": "relative shrink-0",
  "group-bottom": "relative shrink-0 border-t border-border/50 border-b border-border/60",
};

export function dashboardToolbarShellClass(
  variant: DashboardToolbarVariant = "standalone",
) {
  return `${TOOLBAR_VARIANT_CLASS[variant]} ${DASHBOARD_TOOLBAR_SURFACE_CLASS}`;
}

/** @deprecated Use dashboardToolbarShellClass — kept for page-header import name. */
export const DASHBOARD_TOOLBAR_CLASS = dashboardToolbarShellClass("standalone");

export const DASHBOARD_TOOLBAR_INNER_CLASS = "relative px-6 py-2 sm:px-8";

export const DASHBOARD_FILTER_TOOLBAR_INNER_CLASS =
  "relative px-6 py-2.5 sm:px-8";

export const TOOLBAR_SELECT_TRIGGER_CLASS =
  "h-8 w-[10.5rem] gap-2 bg-background focus:border-input focus:ring-0 focus-visible:border-input focus-visible:ring-0";

export const TOOLBAR_INPUT_CLASS =
  "h-8 bg-background text-xs focus-visible:border-input focus-visible:ring-0";
