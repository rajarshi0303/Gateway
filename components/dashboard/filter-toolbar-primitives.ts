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

/** Compact chart-card filter — icon + value, grouped dropdown label. */
export const CHART_FILTER_SELECT_TRIGGER_CLASS =
  "h-8 w-auto min-w-[9.5rem] gap-2 bg-background text-xs shadow-none focus:border-input focus:ring-0 focus-visible:border-input focus-visible:ring-0";

/** Full-width panel / form filter — matches toolbar styling at form-field height. */
export const PANEL_SELECT_TRIGGER_CLASS =
  "h-9 w-full gap-2 bg-background text-sm shadow-none focus:border-input focus:ring-0 focus-visible:border-input focus-visible:ring-0 data-[placeholder]:text-muted-foreground";

export const TOOLBAR_INPUT_CLASS =
  "h-8 bg-background text-xs focus-visible:border-input focus-visible:ring-0";

/** Highlighted pill for page-header primary actions — matches active analytics views toolbar links. */
export const DASHBOARD_HEADER_ACTION_BUTTON_CLASS =
  "h-8 gap-1.5 rounded-md border-brand-border/70 bg-brand-subtle/40 px-2.5 text-xs font-medium text-foreground shadow-none transition-colors hover:bg-brand-subtle/60 focus-visible:border-input focus-visible:ring-0";
