import type { LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ColumnHeader({
  icon: Icon,
  title,
  badge,
  badgeClassName,
  description,
}: {
  icon: LucideIcon;
  title: string;
  badge: string;
  badgeClassName?: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <Badge variant="outline" className={cn("text-[10px]", badgeClassName)}>
            {badge}
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

export function OverviewFieldCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="rounded-lg gap-0 py-0 shadow-sm">
      <CardHeader className="gap-3 px-5 pt-5 pb-0">
        <div className="flex size-9 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
          <Icon className="size-[18px]" />
        </div>
        <div className="space-y-1">
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          <CardDescription className="text-xs leading-relaxed">
            {description}
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent className="px-5 pt-4 pb-5">{children}</CardContent>
    </Card>
  );
}

export type SpendTone = "healthy" | "near" | "exceeded";

const TONE_VALUE_CLASS: Record<SpendTone, string> = {
  healthy: "text-emerald-600 dark:text-emerald-400",
  near: "text-amber-600 dark:text-amber-400",
  exceeded: "text-red-600 dark:text-red-400",
};

const TONE_BAR_CLASS: Record<SpendTone, string> = {
  healthy: "bg-emerald-500",
  near: "bg-amber-500",
  exceeded: "bg-destructive",
};

export function BudgetUsageBar({
  label,
  pct,
  tone,
}: {
  label: string;
  pct: number;
  tone: SpendTone;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border/50 bg-muted/10 px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span
          className={cn(
            "text-xs font-semibold tabular-nums",
            TONE_VALUE_CLASS[tone],
          )}
        >
          {pct.toFixed(0)}%
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all duration-500",
            TONE_BAR_CLASS[tone],
          )}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}

export function PanelEmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <Card className="rounded-lg gap-0 border-dashed bg-muted/20 py-0 shadow-none">
      <CardContent className="flex flex-col items-center px-5 py-10 text-center">
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
          <Icon className="size-4" />
        </div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}
