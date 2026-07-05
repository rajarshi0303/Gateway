import { cn } from "@/lib/utils";

import {
  DASHBOARD_FILTER_TOOLBAR_INNER_CLASS,
  type DashboardToolbarVariant,
  dashboardToolbarShellClass,
} from "./filter-toolbar-primitives";

type DashboardFilterToolbarShellProps = {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  footer?: React.ReactNode;
  footerClassName?: string;
  variant?: DashboardToolbarVariant;
};

export function DashboardFilterToolbarShell({
  children,
  className,
  innerClassName,
  footer,
  footerClassName,
  variant = "standalone",
}: DashboardFilterToolbarShellProps) {
  return (
    <div
      className={cn(dashboardToolbarShellClass(variant), "z-30", className)}
    >
      <div
        className={cn(
          DASHBOARD_FILTER_TOOLBAR_INNER_CLASS,
          "flex flex-wrap items-center gap-2",
          innerClassName,
        )}
      >
        {children}
      </div>
      {footer ? (
        <div
          className={cn(
            DASHBOARD_FILTER_TOOLBAR_INNER_CLASS,
            "flex flex-wrap items-center gap-1.5 border-t border-border/40",
            footerClassName,
          )}
        >
          {footer}
        </div>
      ) : null}
    </div>
  );
}
