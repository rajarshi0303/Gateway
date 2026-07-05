"use client";

import { Boxes, Layers } from "lucide-react";

import { ProviderLogo } from "@/components/provider-logo";
import { cn } from "@/lib/utils";

export type ForecastBreakdownRow = {
  key: string;
  name: string;
  spend: number;
  projected: number;
};

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

const PROVIDER_BAR: Record<string, { spend: string; track: string }> = {
  openai: {
    spend: "bg-emerald-500",
    track: "bg-emerald-500/18 dark:bg-emerald-500/22",
  },
  anthropic: {
    spend: "bg-violet-500",
    track: "bg-violet-500/18 dark:bg-violet-500/22",
  },
};

const DEFAULT_BAR = {
  spend: "bg-brand-strong dark:bg-brand",
  track: "bg-brand/18 dark:bg-brand/22",
};

function inferProviderFromModel(model: string): string | null {
  const name = model.toLowerCase();
  if (name.startsWith("claude")) return "anthropic";
  if (
    name.startsWith("gpt") ||
    name.startsWith("o1") ||
    name.startsWith("o3") ||
    name.startsWith("o4")
  ) {
    return "openai";
  }
  return null;
}

function barColors(name: string, variant: "provider" | "model") {
  if (variant === "provider") {
    return PROVIDER_BAR[name.toLowerCase()] ?? DEFAULT_BAR;
  }

  const provider = inferProviderFromModel(name);
  if (provider) {
    return PROVIDER_BAR[provider] ?? DEFAULT_BAR;
  }
  return DEFAULT_BAR;
}

export function ForecastBreakdownLegend({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded-full border border-border/50 bg-muted/20 px-3 py-1.5 text-[10px] text-muted-foreground",
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-brand-strong dark:bg-brand" />
        Spend so far
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-brand/20 ring-1 ring-brand/30" />
        Projected month-end
      </span>
    </div>
  );
}

function BreakdownColumnHeaders() {
  return (
    <div className="mb-2 grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem] items-center gap-x-3 px-3 text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80">
      <span>Name</span>
      <span className="text-right">So far</span>
      <span className="text-right">Projected</span>
    </div>
  );
}

function BreakdownRowBar({
  row,
  variant,
  maxProjected,
}: {
  row: ForecastBreakdownRow;
  variant: "provider" | "model";
  maxProjected: number;
}) {
  const colors = barColors(row.name, variant);
  const projectedShare =
    maxProjected > 0 ? Math.max((row.projected / maxProjected) * 100, 6) : 0;
  const spendShare =
    row.projected > 0
      ? Math.max((row.spend / row.projected) * projectedShare, 0)
      : 0;
  const spendPctOfProjected =
    row.projected > 0 ? Math.round((row.spend / row.projected) * 100) : 0;
  const providerHint =
    variant === "model" ? inferProviderFromModel(row.name) : row.name;

  return (
    <div className="rounded-lg border border-border/40 bg-background/70 px-3 py-2.5 transition-colors hover:border-border/60 hover:bg-muted/15">
      <div className="grid grid-cols-[minmax(0,1fr)_4.5rem_4.5rem] items-center gap-x-3">
        <div className="flex min-w-0 items-center gap-2">
          {variant === "provider" ? (
            <ProviderLogo provider={row.name} size={22} />
          ) : providerHint ? (
            <ProviderLogo provider={providerHint} size={22} />
          ) : (
            <div className="flex size-[22px] shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
              <Boxes className="size-3" />
            </div>
          )}
          <div className="min-w-0">
            <p
              className={cn(
                "truncate text-xs font-medium text-foreground",
                variant === "model" && "font-mono text-[11px]",
                variant === "provider" && "capitalize",
              )}
              title={row.name}
            >
              {row.name}
            </p>
            <p className="text-[10px] tabular-nums text-muted-foreground">
              {spendPctOfProjected}% of projected used
            </p>
          </div>
        </div>

        <span className="text-right text-[11px] tabular-nums text-muted-foreground">
          {usd(row.spend)}
        </span>
        <span className="text-right text-xs font-semibold tabular-nums text-foreground">
          {usd(row.projected)}
        </span>
      </div>

      <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted/35">
        <div
          className={cn(
            "absolute inset-y-0 left-0 rounded-full transition-all duration-500",
            colors.track,
          )}
          style={{ width: `${projectedShare}%` }}
        />
        <div
          className={cn(
            "absolute inset-y-0 left-0 rounded-full transition-all duration-500",
            colors.spend,
          )}
          style={{ width: `${Math.min(spendShare, projectedShare)}%` }}
        />
      </div>
    </div>
  );
}

export function ForecastBreakdownPanel({
  title,
  description,
  variant,
  rows,
  embedded = false,
  showLegend = true,
}: {
  title: string;
  description: string;
  variant: "provider" | "model";
  rows: ForecastBreakdownRow[];
  embedded?: boolean;
  showLegend?: boolean;
}) {
  const Icon = variant === "provider" ? Layers : Boxes;
  const maxProjected = rows.reduce(
    (max, row) => Math.max(max, row.projected),
    0,
  );
  const totalSpend = rows.reduce((sum, row) => sum + row.spend, 0);
  const totalProjected = rows.reduce((sum, row) => sum + row.projected, 0);

  if (rows.length === 0) {
    return (
      <div
        className={cn(
          embedded ? "px-4 py-8 sm:px-5" : "px-5 py-8",
          "text-center text-sm text-muted-foreground",
        )}
      >
        No spend recorded.
      </div>
    );
  }

  return (
    <div className={cn(embedded ? "px-4 py-4 sm:px-5" : "px-5 py-4")}>
      <div className="mb-3 flex flex-col gap-3 border-b border-border/50 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/50 bg-muted/30 text-muted-foreground">
            <Icon className="size-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-foreground">
              {title}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              {description}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col gap-2 sm:items-end">
          <div className="flex items-end gap-4 sm:flex-col sm:items-end sm:gap-1">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Spend so far
              </span>
              <span className="text-sm font-semibold tabular-nums leading-none text-muted-foreground">
                {usd(totalSpend)}
              </span>
            </div>
            <div className="flex flex-col gap-0.5 sm:items-end">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Total projected
              </span>
              <span className="text-xl font-bold tabular-nums leading-none tracking-tight text-foreground">
                {usd(totalProjected)}
              </span>
            </div>
          </div>
          {showLegend ? <ForecastBreakdownLegend /> : null}
        </div>
      </div>

      <BreakdownColumnHeaders />

      <div className="flex flex-col gap-2">
        {rows.map((row) => (
          <BreakdownRowBar
            key={row.key}
            row={row}
            variant={variant}
            maxProjected={maxProjected}
          />
        ))}
      </div>
    </div>
  );
}
