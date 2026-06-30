import type { LucideIcon } from "lucide-react";

import {
  DASHBOARD_TOOLBAR_CLASS,
  DASHBOARD_TOOLBAR_GLOW_CLASS,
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
  description: string;
  badge?: PageHeaderBadge;
  actions?: React.ReactNode;
};

export function DashboardPageHeader({
  icon: Icon,
  title,
  description,
  badge,
  actions,
}: DashboardPageHeaderProps) {
  return (
    <div className={cn(DASHBOARD_TOOLBAR_CLASS, "px-0 py-0")}>
      <div className={DASHBOARD_TOOLBAR_GLOW_CLASS} />
      <div className={cn(DASHBOARD_TOOLBAR_INNER_CLASS, "flex items-center justify-between gap-3")}>
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-linear-to-br from-brand-subtle via-background to-brand-subtle/40 shadow-sm shadow-brand-glow/30 ring-1 ring-brand-border/20">
            <Icon className="size-3.5 text-brand-strong dark:text-brand" />
          </div>
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h1 className="text-sm font-semibold leading-none tracking-tight text-foreground">
                {title}
              </h1>
              {badge ? (
                <span
                  className={cn(
                    "inline-flex h-5 items-center gap-1 rounded-full border px-2 text-[11px] font-medium leading-none tracking-tight",
                    badge.variant === "live"
                      ? "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : "border-border/70 bg-muted/50 text-muted-foreground",
                  )}
                >
                  {badge.variant === "live" ? (
                    <span className="relative flex size-1.5 shrink-0">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                    </span>
                  ) : null}
                  {badge.label}
                </span>
              ) : null}
            </div>
            <p className="text-[11px] leading-snug text-muted-foreground">
              {description}
            </p>
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
