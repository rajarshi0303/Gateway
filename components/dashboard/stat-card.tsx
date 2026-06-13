import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StatDelta = {
  label: string;
  tone: "good" | "bad" | "neutral";
};

export type StatStatus = "ok" | "warning" | "critical";
export type StatAccent = "indigo" | "emerald" | "violet" | "amber" | "sky" | "default";

type StatCardProps = {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  delta?: StatDelta;
  size?: "default" | "hero";
  status?: StatStatus;
  accent?: StatAccent;
};

const DELTA_PILL: Record<StatDelta["tone"], string> = {
  good: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/60 dark:text-emerald-400",
  bad: "border-red-200 bg-red-50 text-red-700 dark:border-red-800/50 dark:bg-red-950/60 dark:text-red-400",
  neutral: "border-border/70 bg-muted/50 text-muted-foreground",
};

const STATUS_ACCENT_STRIP: Record<StatStatus, string> = {
  ok: "",
  warning: "bg-amber-400 dark:bg-amber-500",
  critical: "bg-red-500 dark:bg-red-400",
};

const STATUS_ICON_BG: Record<StatStatus, string> = {
  ok: "",
  warning: "bg-amber-500/10 border border-amber-300/50 dark:border-amber-700/40",
  critical: "bg-red-500/10 border border-red-300/50 dark:border-red-800/40",
};

const STATUS_ICON_COLOR: Record<StatStatus, string> = {
  ok: "",
  warning: "text-amber-600 dark:text-amber-400",
  critical: "text-red-600 dark:text-red-400",
};

const STATUS_VALUE: Record<StatStatus, string> = {
  ok: "text-foreground",
  warning: "text-amber-700 dark:text-amber-300",
  critical: "text-red-700 dark:text-red-300",
};

const STATUS_BORDER: Record<StatStatus, string> = {
  ok: "",
  warning: "border-amber-300/60 dark:border-amber-800/50",
  critical: "border-red-300/60 dark:border-red-800/50",
};

const ACCENT_ICON_BG: Record<StatAccent, string> = {
  indigo: "bg-indigo-500/10 border border-indigo-200/60 dark:border-indigo-700/40",
  emerald: "bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-700/40",
  violet: "bg-violet-500/10 border border-violet-200/60 dark:border-violet-700/40",
  amber: "bg-amber-500/10 border border-amber-200/60 dark:border-amber-700/40",
  sky: "bg-sky-500/10 border border-sky-200/60 dark:border-sky-700/40",
  default: "bg-muted/70 border border-border/60",
};

const ACCENT_ICON_COLOR: Record<StatAccent, string> = {
  indigo: "text-indigo-600 dark:text-indigo-400",
  emerald: "text-emerald-600 dark:text-emerald-400",
  violet: "text-violet-600 dark:text-violet-400",
  amber: "text-amber-600 dark:text-amber-400",
  sky: "text-sky-600 dark:text-sky-400",
  default: "text-muted-foreground",
};

const ACCENT_ORB: Record<StatAccent, string> = {
  indigo: "bg-indigo-500/10",
  emerald: "bg-emerald-500/10",
  violet: "bg-violet-500/10",
  amber: "bg-amber-500/10",
  sky: "bg-sky-500/10",
  default: "bg-primary/[0.06]",
};

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  delta,
  size = "default",
  status = "ok",
  accent = "default",
}: StatCardProps) {
  const hero = size === "hero";
  const flagged = status !== "ok";

  const iconBg = flagged ? STATUS_ICON_BG[status] : ACCENT_ICON_BG[accent];
  const iconColor = flagged ? STATUS_ICON_COLOR[status] : ACCENT_ICON_COLOR[accent];

  return (
    <Card
      className={cn(
        "group relative overflow-hidden gap-0 transition-all duration-200",
        "hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/6 dark:hover:shadow-black/20",
        hero ? "py-6" : "py-5",
        flagged && STATUS_BORDER[status],
        hero && !flagged && accent === "amber" && "ring-1 ring-primary/20 dark:ring-primary/30",
      )}
    >
      {/* Gradient wash on hero cards */}
      {hero && !flagged && (
        <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/5 via-transparent to-transparent" />
      )}

      {/* Decorative blurred orb — top-right, hero only */}
      {hero && !flagged && (
        <div
          className={cn(
            "pointer-events-none absolute -right-10 -top-10 size-36 rounded-full blur-3xl",
            ACCENT_ORB[accent],
          )}
        />
      )}

      {/* Top gradient shimmer line on hero */}
      {hero && !flagged && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/35 to-transparent" />
      )}

      {/* Left accent strip for warning / critical */}
      {flagged && (
        <div
          className={cn(
            "absolute inset-y-0 left-0 w-[3px] rounded-l-[inherit]",
            STATUS_ACCENT_STRIP[status],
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
              "flex shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
              hero ? "size-10" : "size-9",
              iconBg,
            )}
          >
            <Icon className={cn(hero ? "size-[18px]" : "size-4", iconColor)} />
          </div>

          {delta && (
            <span
              className={cn(
                "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
                DELTA_PILL[delta.tone],
              )}
            >
              {delta.label}
            </span>
          )}
        </div>

        {/* Row 2 — value + label */}
        <div className="flex flex-col gap-1">
          <span
            className={cn(
              "font-bold tracking-tight tabular-nums leading-none",
              hero ? "text-[2.25rem]" : "text-[1.875rem]",
              STATUS_VALUE[status],
            )}
          >
            {value}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/80">
            {label}
          </span>
        </div>

        {/* Row 3 — hint separated by a rule */}
        {hint && (
          <div className="border-t border-border/40 pt-2.5">
            <span className="text-[11px] leading-relaxed text-muted-foreground/80">
              {hint}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
