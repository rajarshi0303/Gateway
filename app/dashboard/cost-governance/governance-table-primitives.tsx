"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateOnlyFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

export const governanceTableHeadClass =
  "h-11 px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:pl-5 last:pr-5";

export const governanceTableCellClass =
  "px-4 py-4 text-left align-middle first:pl-5 last:pr-5";

export function formatBudgetPeriod(periodStart: string): string {
  const [year, month] = periodStart.split("-");
  const idx = Number(month) - 1;
  const name = idx >= 0 && idx < 12 ? MONTHS[idx] : month;
  return `${name} ${year}`;
}

export function formatGovernanceDate(iso: string, dateOnly = false): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return dateOnly ? dateOnlyFormatter.format(d) : dateFormatter.format(d);
}

export function relativeGovernanceTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const diffMs = Date.now() - d.getTime();
  const s = Math.floor(diffMs / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `about ${months} month${months === 1 ? "" : "s"} ago`;
  const years = Math.floor(months / 12);
  return `about ${years} year${years === 1 ? "" : "s"} ago`;
}

type StatusTone =
  | "success"
  | "warning"
  | "danger"
  | "neutral"
  | "info"
  | "scheduled";

const STATUS_TONE_CLASS: Record<StatusTone, string> = {
  success:
    "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
  warning:
    "border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300",
  danger:
    "border-red-200/70 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300",
  neutral:
    "border-border/70 bg-muted/40 text-muted-foreground",
  info:
    "border-sky-200/70 bg-sky-50 text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-300",
  scheduled:
    "border-emerald-200/60 bg-emerald-50/80 text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-400",
};

export function GovernanceStatusPill({
  label,
  tone,
}: {
  label: string;
  tone: StatusTone;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        STATUS_TONE_CLASS[tone],
      )}
    >
      {label}
    </span>
  );
}

export function GovernanceTypeIcon({
  icon: Icon,
  className,
}: {
  icon: LucideIcon;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30 text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-4" />
    </div>
  );
}

export function GovernanceTimeCell({
  iso,
  dateOnly = false,
}: {
  iso: string;
  dateOnly?: boolean;
}) {
  return (
    <div className="flex min-w-38 flex-col gap-0.5">
      <span className="text-sm text-foreground">
        {formatGovernanceDate(iso, dateOnly)}
      </span>
      <span className="text-xs text-muted-foreground">
        {relativeGovernanceTime(iso)}
      </span>
    </div>
  );
}

export function GovernancePeriodCell({ periodStart }: { periodStart: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/40 text-[11px] font-semibold text-muted-foreground">
        {formatBudgetPeriod(periodStart).slice(0, 1)}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {formatBudgetPeriod(periodStart)}
          </span>
          <span className="rounded-full border border-border/60 bg-muted/30 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Period
          </span>
        </div>
      </div>
    </div>
  );
}

export function GovernanceDataTable({
  head,
  children,
  emptyMessage,
  isEmpty,
  embedded = false,
}: {
  head: ReactNode;
  children: ReactNode;
  emptyMessage: string;
  isEmpty: boolean;
  embedded?: boolean;
}) {
  if (isEmpty) {
    return (
      <div
        className={cn(
          "px-4 py-10 text-center text-sm text-muted-foreground",
          embedded
            ? "bg-card"
            : "rounded-lg border border-border/60 bg-card",
        )}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden bg-card",
        embedded
          ? "border-0"
          : "rounded-lg border border-border/60",
      )}
    >
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 bg-muted/20 hover:bg-muted/20">
            {head}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

export function GovernanceDataRow({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <TableRow
      className={cn(
        "border-border/50 transition-colors hover:bg-muted/20",
        className,
      )}
    >
      {children}
    </TableRow>
  );
}

export {
  TableCell,
  TableHead,
};
