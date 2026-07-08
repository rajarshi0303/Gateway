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
    <Card className="axion-card group h-full gap-0 border-border/50 bg-card/80 py-0 shadow-sm backdrop-blur-[2px]">
      <CardContent className="flex h-full flex-col gap-2.5 px-4 py-4">
        <div className="flex items-center gap-2.5">
          {Icon ? (
            <div
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-lg border border-border/50 bg-muted/40 text-muted-foreground transition-colors duration-200 group-hover:border-brand-border/40 group-hover:bg-brand-subtle/30 group-hover:text-brand-strong dark:group-hover:text-brand",
                iconClassName,
              )}
            >
              <Icon className="size-3.5" />
            </div>
          ) : null}
          <span className="text-xs font-medium tracking-tight text-muted-foreground">
            {label}
          </span>
        </div>

        <span
          className={cn(
            "text-[1.625rem] font-semibold tabular-nums leading-none tracking-tight text-foreground",
            valueClassName,
          )}
        >
          {value}
        </span>

        <div
          className={cn(
            "h-1 w-full shrink-0 overflow-hidden rounded-full",
            progress != null ? "bg-muted/80" : "bg-transparent",
          )}
          aria-hidden={progress == null}
        >
          {progress != null ? (
            <div
              className={cn(
                "h-full rounded-full bg-brand transition-all duration-500 ease-out",
                progressClassName,
              )}
              style={{
                width: `${Math.min(Math.max(progress, 0), 100)}%`,
              }}
            />
          ) : null}
        </div>

        <p className="line-clamp-2 min-h-8 text-xs leading-snug text-muted-foreground/90">
          {hint}
        </p>
      </CardContent>
    </Card>
  );
}
