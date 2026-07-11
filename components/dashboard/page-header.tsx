import type { LucideIcon } from "lucide-react";

import {
  DASHBOARD_TOOLBAR_CLASS,
  DASHBOARD_TOOLBAR_INNER_CLASS,
} from "@/components/dashboard/filter-toolbar-primitives";
import { cn } from "@/lib/utils";

type PageHeaderBadge = {
  label: string;
  variant?: "live" | "default";
};

type DashboardPageHeaderProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  badge?: PageHeaderBadge;
  actions?: React.ReactNode;
  className?: string;
};

export function DashboardPageHeader({
  icon: Icon,
  title,
  description,
  badge,
  actions,
  className,
}: DashboardPageHeaderProps) {
  return (
    <div className={cn(DASHBOARD_TOOLBAR_CLASS, "px-0 py-0", className)}>
      <div
        className={cn(
          DASHBOARD_TOOLBAR_INNER_CLASS,
          "flex items-center justify-between gap-4 py-3 sm:py-3.5",
        )}
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-brand-border/50 bg-linear-to-br from-brand-subtle via-background to-brand-subtle/30 shadow-sm shadow-brand-glow/20 ring-1 ring-brand-border/15 transition-shadow duration-200"
            aria-hidden
          >
            <Icon className="size-4 text-brand-strong dark:text-brand" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="truncate text-[15px] font-semibold leading-none tracking-tight text-foreground">
                {title}
              </h1>
              {badge ? (
                <span
                  className={cn(
                    "inline-flex h-5 items-center gap-1.5 rounded-full border px-2 text-[11px] font-medium leading-none tracking-tight",
                    badge.variant === "live"
                      ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-400"
                      : "border-border/70 bg-muted/40 text-muted-foreground",
                  )}
                >
                  {badge.variant === "live" ? (
                    <span className="relative flex size-1.5 shrink-0">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                      <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                    </span>
                  ) : null}
                  {badge.label}
                </span>
              ) : null}
            </div>
            {description ? (
              <p className="max-w-2xl truncate text-xs leading-snug text-muted-foreground sm:text-[13px] sm:leading-snug">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
