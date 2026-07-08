import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type StatDelta = {
  label: string;
  tone: "good" | "bad" | "neutral";
};

export type StatStatus = "ok" | "warning" | "critical";
export type StatAccent =
  | "indigo"
  | "emerald"
  | "violet"
  | "amber"
  | "sky"
  | "default";

type StatCardProps = {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  delta?: StatDelta;
  size?: "default" | "hero" | "compact";
  status?: StatStatus;
  accent?: StatAccent;
};

const DELTA_PILL: Record<StatDelta["tone"], string> = {
  good: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  bad: "border-destructive/25 bg-destructive/10 text-destructive",
  neutral: "border-border/70 bg-muted/50 text-muted-foreground",
};

const STATUS_ACCENT_STRIP: Record<StatStatus, string> = {
  ok: "",
  warning: "bg-amber-500",
  critical: "bg-destructive",
};

const STATUS_ICON_BG: Record<StatStatus, string> = {
  ok: "",
  warning: "bg-amber-500/10 border border-amber-500/25",
  critical: "bg-destructive/10 border border-destructive/25",
};

const STATUS_ICON_COLOR: Record<StatStatus, string> = {
  ok: "",
  warning: "text-amber-600 dark:text-amber-400",
  critical: "text-destructive",
};

const STATUS_VALUE: Record<StatStatus, string> = {
  ok: "",
  warning: "text-amber-700 dark:text-amber-300",
  critical: "text-destructive",
};

const STATUS_BORDER: Record<StatStatus, string> = {
  ok: "",
  warning: "border-amber-500/30",
  critical: "border-destructive/30",
};

const ACCENT_ICON_BG: Record<StatAccent, string> = {
  amber:
    "bg-brand-subtle border border-brand-border/50",
  emerald: "bg-emerald-500/10 border border-emerald-500/25",
  violet: "bg-violet-500/10 border border-violet-500/25",
  sky: "bg-sky-500/10 border border-sky-500/25",
  indigo: "bg-indigo-500/10 border border-indigo-500/25",
  default: "bg-muted/60 border border-border/50",
};

const ACCENT_ICON_COLOR: Record<StatAccent, string> = {
  amber: "text-brand-strong dark:text-brand",
  emerald: "text-emerald-600 dark:text-emerald-400",
  violet: "text-violet-600 dark:text-violet-400",
  sky: "text-sky-600 dark:text-sky-400",
  indigo: "text-indigo-600 dark:text-indigo-400",
  default: "text-muted-foreground",
};

const ACCENT_CARD_BORDER: Record<StatAccent, string> = {
  amber: "border-brand-border/40",
  emerald: "border-emerald-500/20",
  violet: "border-violet-500/20",
  sky: "border-sky-500/20",
  indigo: "border-indigo-500/20",
  default: "border-border/60",
};

const ACCENT_GRADIENT: Record<StatAccent, string> = {
  amber: "from-brand-subtle/40 dark:from-brand-subtle/25",
  emerald: "from-emerald-500/10 dark:from-emerald-500/8",
  violet: "from-violet-500/10 dark:from-violet-500/8",
  sky: "from-sky-500/10 dark:from-sky-500/8",
  indigo: "from-indigo-500/10 dark:from-indigo-500/8",
  default: "from-primary/5",
};

const ACCENT_SHIMMER: Record<StatAccent, string> = {
  amber: "via-brand/35 dark:via-brand/40",
  emerald: "via-emerald-500/30",
  violet: "via-violet-500/30",
  sky: "via-sky-500/30",
  indigo: "via-indigo-500/30",
  default: "via-primary/40",
};

const ACCENT_ORB: Record<StatAccent, string> = {
  amber: "bg-brand-glow",
  emerald: "bg-emerald-500/12",
  violet: "bg-violet-500/12",
  sky: "bg-sky-500/12",
  indigo: "bg-indigo-500/12",
  default: "bg-primary/8",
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
  const compact = size === "compact";
  const hero = size === "hero";
  const flagged = status !== "ok";

  const iconBg = flagged ? STATUS_ICON_BG[status] : ACCENT_ICON_BG[accent];
  const iconColor = flagged
    ? STATUS_ICON_COLOR[status]
    : ACCENT_ICON_COLOR[accent];

  if (compact) {
    return (
      <Card
        className={cn(
          "group relative overflow-hidden gap-0 py-0 transition-all duration-200 axion-card",
          "bg-card dark:bg-card",
          "hover:border-border hover:shadow-sm dark:hover:shadow-black/15",
          flagged ? STATUS_BORDER[status] : ACCENT_CARD_BORDER[accent],
        )}
      >
        {!flagged && (
          <div
            className={cn(
              "pointer-events-none absolute inset-0 bg-linear-to-br via-transparent to-transparent opacity-80",
              ACCENT_GRADIENT[accent],
            )}
          />
        )}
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
            "relative flex gap-3 px-3.5 py-3",
            flagged ? "pl-4" : undefined,
          )}
        >
          <div
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-lg",
              iconBg,
            )}
          >
            <Icon className={cn("size-3.5", iconColor)} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-medium tracking-tight text-muted-foreground">
                {label}
              </span>
              {delta ? (
                <span
                  className={cn(
                    "shrink-0 rounded-full border px-1.5 py-px text-[10px] font-semibold tabular-nums leading-tight",
                    DELTA_PILL[delta.tone],
                  )}
                >
                  {delta.label}
                </span>
              ) : null}
            </div>

            <span
              className={cn(
                "truncate text-lg font-semibold tabular-nums leading-tight tracking-tight",
                flagged
                  ? STATUS_VALUE[status]
                  : "text-foreground",
              )}
            >
              {value}
            </span>

            {hint ? (
              <span className="line-clamp-2 text-[11px] leading-snug text-muted-foreground/85">
                {hint}
              </span>
            ) : null}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "group relative overflow-hidden gap-0 transition-all duration-200 axion-card",
        "bg-card dark:bg-card",
        "hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/8 dark:hover:shadow-black/20",
        hero ? "py-6" : "py-5",
        flagged ? STATUS_BORDER[status] : ACCENT_CARD_BORDER[accent],
      )}
    >
      {/* Accent-tinted gradient wash on hero */}
      {hero && !flagged && (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 bg-linear-to-br via-transparent to-transparent",
            ACCENT_GRADIENT[accent],
          )}
        />
      )}

      {/* Blurred orb — top-right, hero only */}
      {hero && !flagged && (
        <div
          className={cn(
            "pointer-events-none absolute -right-10 -top-10 size-36 rounded-full blur-3xl",
            ACCENT_ORB[accent],
          )}
        />
      )}

      {/* Top shimmer line on hero — accent-colored */}
      {hero && !flagged && (
        <div
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent to-transparent",
            ACCENT_SHIMMER[accent],
          )}
        />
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
        className={cn("flex flex-col gap-4", flagged ? "pl-5" : undefined)}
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
            <Icon
              className={cn(hero ? "size-[18px]" : "size-4", iconColor)}
            />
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
              "font-semibold tracking-tight tabular-nums leading-none",
              hero ? "text-[2.125rem]" : "text-[1.75rem]",
              flagged ? STATUS_VALUE[status] : "text-foreground",
            )}
          >
            {value}
          </span>
          <span className="text-xs font-medium tracking-tight text-muted-foreground">
            {label}
          </span>
        </div>

        {/* Row 3 — hint separated by a subtle rule */}
        {hint && (
          <div className="border-t border-border/40 pt-2.5">
            <span className="text-xs leading-relaxed text-muted-foreground/90">
              {hint}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
