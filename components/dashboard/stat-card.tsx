import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StatDelta = {
  label: string;
  tone: "good" | "bad" | "neutral";
};

export type StatStatus = "ok" | "warning" | "critical";

type StatCardProps = {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  delta?: StatDelta;
  size?: "default" | "hero";
  status?: StatStatus;
};

// Delta rendered as a pill badge in the card's top-right corner.
const DELTA_PILL: Record<StatDelta["tone"], string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/60 dark:text-emerald-400",
  bad: "border-red-200 bg-red-50 text-red-700 dark:border-red-800/50 dark:bg-red-950/60 dark:text-red-400",
  neutral: "border-border bg-muted/60 text-muted-foreground",
};

// Left accent strip color.
const STATUS_ACCENT: Record<StatStatus, string> = {
  ok: "",
  warning: "bg-amber-400 dark:bg-amber-500",
  critical: "bg-red-500",
};

// Icon container background.
const STATUS_ICON_BG: Record<StatStatus, string> = {
  ok: "",
  warning: "bg-amber-500/10",
  critical: "bg-red-500/10",
};

// Icon color.
const STATUS_ICON_COLOR: Record<StatStatus, string> = {
  ok: "text-muted-foreground",
  warning: "text-amber-600 dark:text-amber-400",
  critical: "text-red-600 dark:text-red-400",
};

// Large metric value color.
const STATUS_VALUE: Record<StatStatus, string> = {
  ok: "text-foreground",
  warning: "text-amber-700 dark:text-amber-300",
  critical: "text-red-700 dark:text-red-300",
};

// Border tint for warning/critical.
const STATUS_BORDER: Record<StatStatus, string> = {
  ok: "",
  warning: "border-amber-300/60 dark:border-amber-800/60",
  critical: "border-red-300/60 dark:border-red-800/60",
};

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  delta,
  size = "default",
  status = "ok",
}: StatCardProps) {
  const hero = size === "hero";
  const flagged = status !== "ok";

  return (
    <Card
      className={cn(
        "group relative overflow-hidden gap-0 transition-all duration-200",
        "hover:-translate-y-0.5 hover:shadow-md",
        hero ? "py-6" : "py-5",
        flagged && STATUS_BORDER[status],
      )}
    >
      {/* Very subtle gradient wash on hero cards */}
      {hero && !flagged && (
        <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/2.5 via-transparent to-transparent" />
      )}

      {/* Left accent strip for warning / critical */}
      {flagged && (
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[3px] rounded-l-[inherit]",
            STATUS_ACCENT[status],
          )}
        />
      )}

      <CardContent
        className={cn(
          "flex flex-col gap-4",
          flagged ? "pl-5" : undefined,
        )}
      >
        {/* Row 1 — icon + delta pill */}
        <div className="flex items-center justify-between gap-2">
          <div
            className={cn(
              "flex items-center justify-center rounded-lg",
              hero ? "size-9" : "size-8",
              flagged
                ? STATUS_ICON_BG[status]
                : hero
                  ? "bg-primary/10"
                  : "bg-muted/60",
            )}
          >
            <Icon
              className={cn(
                hero ? "size-[18px]" : "size-4",
                flagged ? STATUS_ICON_COLOR[status] : hero ? "text-primary/70" : "text-muted-foreground",
              )}
            />
          </div>

          {delta && (
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                DELTA_PILL[delta.tone],
              )}
            >
              {delta.label}
            </span>
          )}
        </div>

        {/* Row 2 — value + label */}
        <div className="flex flex-col gap-0.5">
          <span
            className={cn(
              "font-bold tracking-tight tabular-nums leading-none",
              hero ? "text-[2.25rem]" : "text-[1.85rem]",
              STATUS_VALUE[status],
            )}
          >
            {value}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </span>
        </div>

        {/* Row 3 — hint (separated by a rule) */}
        {hint && (
          <div className="border-t border-border/50 pt-2">
            <span className="text-[11px] leading-relaxed text-muted-foreground/80">
              {hint}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
