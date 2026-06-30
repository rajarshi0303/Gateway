import { cn } from "@/lib/utils";

import {
  DASHBOARD_TOOLBAR_CLASS,
  DASHBOARD_TOOLBAR_GLOW_CLASS,
  DASHBOARD_FILTER_TOOLBAR_INNER_CLASS,
} from "./filter-toolbar-primitives";

type DashboardFilterToolbarShellProps = {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  footer?: React.ReactNode;
  footerClassName?: string;
};

export function DashboardFilterToolbarShell({
  children,
  className,
  innerClassName,
  footer,
  footerClassName,
}: DashboardFilterToolbarShellProps) {
  return (
    <div className={cn(DASHBOARD_TOOLBAR_CLASS, "z-30", className)}>
      <div className={DASHBOARD_TOOLBAR_GLOW_CLASS} />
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
