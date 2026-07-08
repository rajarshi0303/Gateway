export type DashboardToolbarVariant = "standalone" | "group-top" | "group-bottom";

/** Shared flat toolbar surface — same canvas language as the page shell. */
export const DASHBOARD_TOOLBAR_SURFACE_CLASS =
  "bg-background/80 backdrop-blur-md supports-backdrop-filter:bg-background/70";

const TOOLBAR_VARIANT_CLASS: Record<DashboardToolbarVariant, string> = {
  standalone: "relative shrink-0 border-b border-border/40",
  "group-top": "relative shrink-0",
  "group-bottom":
    "relative shrink-0 border-t border-border/35 border-b border-border/40",
};

export function dashboardToolbarShellClass(
  variant: DashboardToolbarVariant = "standalone",
) {
  return `${TOOLBAR_VARIANT_CLASS[variant]} ${DASHBOARD_TOOLBAR_SURFACE_CLASS}`;
}

/** @deprecated Use dashboardToolbarShellClass — kept for page-header import name. */
export const DASHBOARD_TOOLBAR_CLASS = dashboardToolbarShellClass("standalone");

export const DASHBOARD_TOOLBAR_INNER_CLASS = "relative px-6 py-2";

export const DASHBOARD_FILTER_TOOLBAR_INNER_CLASS =
  "relative px-6 py-2";

/** Matches compact page frame padding (playground, request logs). */
export const DASHBOARD_TOOLBAR_INNER_COMPACT_CLASS = "relative px-6 py-2";

export const TOOLBAR_SELECT_TRIGGER_CLASS =
  "h-8 w-[10.5rem] gap-2 rounded-lg bg-background/80 focus:border-input focus:ring-0 focus-visible:border-input focus-visible:ring-0";

/** Compact chart-card filter — icon + value, grouped dropdown label. */
export const CHART_FILTER_SELECT_TRIGGER_CLASS =
  "h-8 w-auto min-w-[9.5rem] gap-2 rounded-lg bg-background/80 text-xs shadow-none focus:border-input focus:ring-0 focus-visible:border-input focus-visible:ring-0";

/** Full-width panel / form filter — matches toolbar styling at form-field height. */
export const PANEL_SELECT_TRIGGER_CLASS =
  "h-9 w-full gap-2 rounded-lg bg-background text-sm shadow-none focus:border-input focus:ring-0 focus-visible:border-input focus-visible:ring-0 data-[placeholder]:text-muted-foreground";

export const TOOLBAR_INPUT_CLASS =
  "h-8 rounded-lg bg-background/80 text-xs focus-visible:border-input focus-visible:ring-0";

/** Highlighted pill for page-header primary actions — matches active analytics views toolbar links. */
export const DASHBOARD_HEADER_ACTION_BUTTON_CLASS =
  "h-8 gap-1.5 rounded-lg border-brand-border/60 bg-brand-subtle/40 px-2.5 text-xs font-medium tracking-tight text-foreground shadow-none transition-all duration-150 hover:bg-brand-subtle/60 hover:shadow-sm hover:shadow-brand-glow/10 focus-visible:border-input focus-visible:ring-0";




