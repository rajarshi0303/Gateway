import type { LucideIcon } from "lucide-react";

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
    <div className="axion-shimmer-top relative border-b border-border/60 bg-linear-to-br from-brand-subtle/60 via-background to-background px-6 py-5 sm:px-8">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_80%_at_0%_0%,oklch(0.97_0.045_210/40%),transparent_55%)] dark:bg-[radial-gradient(ellipse_70%_80%_at_0%_0%,oklch(0.28_0.065_210/35%),transparent_55%)]" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-border/60 bg-linear-to-br from-brand-subtle via-background to-brand-subtle/40 shadow-sm shadow-brand-glow/30 ring-1 ring-brand-border/20">
            <Icon className="size-5 text-brand-strong dark:text-brand" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              {badge ? (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    badge.variant === "live"
                      ? "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400"
                      : "border-border/70 bg-muted/50 text-muted-foreground",
                  )}
                >
                  {badge.variant === "live" ? (
                    <span className="relative flex size-1.5">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                    </span>
                  ) : null}
                  {badge.label}
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          </div>
        </div>
        {actions ? (
          <div className="flex shrink-0 items-center gap-2">{actions}</div>
        ) : null}
      </div>
    </div>
  );
}
