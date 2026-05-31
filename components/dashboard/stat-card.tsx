import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// Period-over-period change shown under the value. `tone` is decided by the
// parent (e.g. rising cost is "bad", rising cache hit rate is "good").
export type StatDelta = {
  label: string; // e.g. "↑ 18% vs prev" or "new"
  tone: "good" | "bad" | "neutral";
};

// Threshold-driven emphasis. "ok" is intentionally unstyled — the dashboard
// stays neutral by default so that any amber/red on a card reads as "look here".
export type StatStatus = "ok" | "warning" | "critical";

type StatCardProps = {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  delta?: StatDelta;
  // "hero" enlarges the value/icon for the top row of daily-check metrics;
  // "default" is the smaller secondary tile.
  size?: "default" | "hero";
  // Surfaces a problem state on the whole card (border + value + icon tint).
  status?: StatStatus;
};

// Color is reserved for signals: a good period-over-period move is *not* a
// problem, so it renders neutral. Only a bad move keeps the red accent.
const DELTA_TONE: Record<StatDelta["tone"], string> = {
  good: "text-muted-foreground",
  bad: "text-red-600 dark:text-red-400",
  neutral: "text-muted-foreground",
};

// Shared severity palette (matches the rate-limit headroom cards).
const STATUS_CARD: Record<StatStatus, string> = {
  ok: "",
  warning: "border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30",
  critical: "border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40",
};

const STATUS_TEXT: Record<StatStatus, string> = {
  ok: "",
  warning: "text-amber-700 dark:text-amber-300",
  critical: "text-red-700 dark:text-red-300",
};

// A single KPI tile for the analytics overview. Pure presentation — the parent
// formats raw numbers into the display string before passing them in.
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
    <Card className={cn("gap-0", hero ? "py-6" : "py-5", STATUS_CARD[status])}>
      <CardContent className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span
            className={cn(
              "font-semibold tracking-tight tabular-nums",
              hero ? "text-3xl" : "text-2xl",
              flagged ? STATUS_TEXT[status] : undefined,
            )}
          >
            {value}
          </span>
          {delta ? (
            <span className={cn("text-xs font-medium tabular-nums", DELTA_TONE[delta.tone])}>
              {delta.label}
            </span>
          ) : null}
          {hint ? (
            <span className="text-xs text-muted-foreground">{hint}</span>
          ) : null}
        </div>
        <Icon
          className={cn(
            "shrink-0",
            flagged ? STATUS_TEXT[status] : "text-muted-foreground",
            hero ? "size-6" : "size-5",
          )}
        />
      </CardContent>
    </Card>
  );
}
