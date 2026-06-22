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
  good: "border-[#C8E0D0] bg-[#F0F9F4] text-[#1A7A52] dark:border-emerald-800/50 dark:bg-emerald-950/60 dark:text-emerald-400",
  bad: "border-[#E8C4CA] bg-[#FEF5F7] text-[#DC3545] dark:border-red-800/50 dark:bg-red-950/60 dark:text-red-400",
  neutral: "border-border/70 bg-muted/50 text-muted-foreground",
};

const STATUS_ACCENT_STRIP: Record<StatStatus, string> = {
  ok: "",
  warning: "bg-[#F59E0B] dark:bg-amber-500",
  critical: "bg-[#DC3545] dark:bg-red-400",
};

const STATUS_ICON_BG: Record<StatStatus, string> = {
  ok: "",
  warning:
    "bg-amber-500/10 border border-amber-300/50 dark:border-amber-700/40",
  critical:
    "bg-[#F5D4D8] border border-[#E8C4CA] dark:bg-red-950/40 dark:border-red-800/50",
};

const STATUS_ICON_COLOR: Record<StatStatus, string> = {
  ok: "",
  warning: "text-amber-600 dark:text-amber-400",
  critical: "text-[#DC3545] dark:text-red-400",
};

const STATUS_VALUE: Record<StatStatus, string> = {
  ok: "",
  warning: "text-amber-700 dark:text-amber-300",
  critical: "text-[#DC3545] dark:text-red-400",
};

const STATUS_BORDER: Record<StatStatus, string> = {
  ok: "",
  warning: "border-amber-300/60 dark:border-amber-800/50",
  critical: "border-[#E8C4CA] dark:border-red-800/50",
};

const ACCENT_ICON_BG: Record<StatAccent, string> = {
  amber:
    "bg-brand-subtle border border-brand-border/60 dark:bg-brand-subtle dark:border-brand-border/50",
  emerald:
    "bg-[#D9E8DC] border border-[#C8E0D0] dark:bg-emerald-950/40 dark:border-emerald-800/50",
  violet:
    "bg-[#E8D9F0] border border-[#DCC8E8] dark:bg-violet-950/40 dark:border-violet-800/50",
  sky: "bg-[#D8EAF4] border border-[#C4D8E8] dark:bg-sky-950/40 dark:border-sky-800/50",
  indigo:
    "bg-[#E4E0F8] border border-[#D0CCEC] dark:bg-indigo-950/40 dark:border-indigo-800/50",
  default: "bg-muted/70 border border-border/60",
};

const ACCENT_ICON_COLOR: Record<StatAccent, string> = {
  amber: "text-brand-strong dark:text-brand",
  emerald: "text-[#2A9D6F] dark:text-emerald-400",
  violet: "text-[#7C5FA8] dark:text-violet-400",
  sky: "text-[#3B8DA8] dark:text-sky-400",
  indigo: "text-[#5B4FA8] dark:text-indigo-400",
  default: "text-muted-foreground",
};

const ACCENT_CARD_BORDER: Record<StatAccent, string> = {
  amber: "border-brand-border/50 dark:border-brand-border/40",
  emerald: "border-[#C8E0D0] dark:border-emerald-900/40",
  violet: "border-[#DCC8E8] dark:border-violet-900/40",
  sky: "border-[#C4D8E8] dark:border-sky-900/40",
  indigo: "border-[#D0CCEC] dark:border-indigo-900/40",
  default: "border-border dark:border-border",
};

const ACCENT_GRADIENT: Record<StatAccent, string> = {
  amber: "from-brand-subtle/50 dark:from-brand-subtle/30",
  emerald: "from-[#D9E8DC]/35 dark:from-emerald-900/15",
  violet: "from-[#E8D9F0]/35 dark:from-violet-900/15",
  sky: "from-[#D8EAF4]/35 dark:from-sky-900/15",
  indigo: "from-[#E4E0F8]/35 dark:from-indigo-900/15",
  default: "from-primary/[0.06]",
};

const ACCENT_SHIMMER: Record<StatAccent, string> = {
  amber: "via-brand/40 dark:via-brand/50",
  emerald: "via-[#2A9D6F]/35 dark:via-emerald-500/40",
  violet: "via-[#7C5FA8]/35 dark:via-violet-500/40",
  sky: "via-[#3B8DA8]/35 dark:via-sky-500/40",
  indigo: "via-[#5B4FA8]/35 dark:via-indigo-500/40",
  default: "via-primary/50",
};

const ACCENT_ORB: Record<StatAccent, string> = {
  amber: "bg-brand-glow",
  emerald: "bg-[#2A9D6F]/14",
  violet: "bg-[#7C5FA8]/14",
  sky: "bg-[#3B8DA8]/14",
  indigo: "bg-[#5B4FA8]/14",
  default: "bg-primary/[0.08]",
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
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/90">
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
              <span className="line-clamp-2 text-[10px] leading-snug text-muted-foreground/80">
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
              "font-bold tracking-tight tabular-nums leading-none",
              hero ? "text-[2.25rem]" : "text-[1.875rem]",
              flagged
                ? STATUS_VALUE[status]
                : "text-[#2C2C2C] dark:text-foreground",
            )}
          >
            {value}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#999999] dark:text-muted-foreground/80">
            {label}
          </span>
        </div>

        {/* Row 3 — hint separated by a warm rule */}
        {hint && (
          <div className="border-t border-border/40 pt-2.5 dark:border-border/40">
            <span className="text-[11px] leading-relaxed text-[#999999] dark:text-muted-foreground/80">
              {hint}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
