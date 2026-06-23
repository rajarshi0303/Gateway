import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type MetricOverviewCardProps = {
  label: string;
  value: string;
  hint: string;
  icon?: LucideIcon;
  iconClassName?: string;
  valueClassName?: string;
  progress?: number;
  progressClassName?: string;
};

export function MetricOverviewCard({
  label,
  value,
  hint,
  icon: Icon,
  iconClassName,
  valueClassName,
  progress,
  progressClassName,
}: MetricOverviewCardProps) {
  return (
    <Card className="axion-card h-full gap-0 border-border/60 bg-card py-0 shadow-sm">
      <CardContent className="flex h-full flex-col gap-2 px-4 py-3.5">
        <div className="flex items-center gap-2">
          {Icon ? (
            <div
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground",
                iconClassName,
              )}
            >
              <Icon className="size-3.5" />
            </div>
          ) : null}
          <span className="text-xs font-medium text-muted-foreground">
            {label}
          </span>
        </div>

        <span
          className={cn(
            "text-2xl font-bold tabular-nums leading-none tracking-tight text-foreground",
            valueClassName,
          )}
        >
          {value}
        </span>

        <div
          className={cn(
            "h-1.5 w-full shrink-0 overflow-hidden rounded-full",
            progress != null ? "bg-[#1C2340]/90 dark:bg-muted" : "bg-transparent",
          )}
          aria-hidden={progress == null}
        >
          {progress != null ? (
            <div
              className={cn(
                "h-full rounded-full bg-brand transition-all duration-500",
                progressClassName,
              )}
              style={{
                width: `${Math.min(Math.max(progress, 0), 100)}%`,
              }}
            />
          ) : null}
        </div>

        <p className="min-h-8 text-[11px] leading-snug text-muted-foreground line-clamp-2">
          {hint}
        </p>
      </CardContent>
    </Card>
  );
}
