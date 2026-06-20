"use client";

import { cn, formatCostUsd } from "@/lib/utils";
import type { ProviderUsageDay } from "./provider-usage-types";

type ProviderUsageSparklineProps = {
  series: ProviderUsageDay[];
  totalRequests: number;
  totalCost: number;
  monthLabel: string;
  strokeClass: string;
  fillClass: string;
};

function buildSparklinePath(
  values: number[],
  width: number,
  height: number,
): { line: string; area: string } | null {
  if (values.length === 0) return null;

  const max = Math.max(...values, 1);
  const step = values.length <= 1 ? 0 : width / (values.length - 1);

  const points = values.map((value, index) => {
    const x = values.length <= 1 ? width / 2 : index * step;
    const y = height - (value / max) * (height - 2) - 1;
    return { x, y };
  });

  const line = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");

  const area = `${line} L ${points[points.length - 1]?.x ?? width} ${height} L 0 ${height} Z`;

  return { line, area };
}

function Sparkline({
  values,
  strokeClass,
  fillClass,
  label,
}: {
  values: number[];
  strokeClass: string;
  fillClass: string;
  label: string;
}) {
  const width = 100;
  const height = 28;
  const paths = buildSparklinePath(values, width, height);
  const hasActivity = values.some((value) => value > 0);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
        {!hasActivity ? (
          <span className="text-[10px] text-muted-foreground/70">No activity</span>
        ) : null}
      </div>
      <div className="relative h-7 w-full overflow-hidden rounded-md bg-muted/30">
        {paths ? (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="size-full"
            aria-hidden
          >
            <path d={paths.area} className={fillClass} />
            <path
              d={paths.line}
              fill="none"
              strokeWidth="1.75"
              vectorEffect="non-scaling-stroke"
              className={strokeClass}
            />
          </svg>
        ) : (
          <div className="flex size-full items-center justify-center text-[10px] text-muted-foreground/70">
            —
          </div>
        )}
      </div>
    </div>
  );
}

export function ProviderUsageSparkline({
  series,
  totalRequests,
  totalCost,
  monthLabel,
  strokeClass,
  fillClass,
}: ProviderUsageSparklineProps) {
  const requestValues = series.map((point) => point.requests);
  const costValues = series.map((point) => point.cost);
  const hasUsage = totalRequests > 0 || totalCost > 0;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border/50 bg-background/60 px-3 py-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-foreground">
            Usage this month
          </p>
          <p className="text-[10px] text-muted-foreground">{monthLabel}</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold tabular-nums text-foreground">
            {totalRequests.toLocaleString()}
            <span className="ml-1.5 text-[11px] font-normal text-muted-foreground">
              req
            </span>
          </p>
          <p className="text-[11px] tabular-nums text-muted-foreground">
            {formatCostUsd(hasUsage ? totalCost : 0)}
          </p>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <Sparkline
          values={requestValues}
          label="Requests"
          strokeClass={cn(strokeClass, "stroke-current")}
          fillClass={cn(fillClass, "fill-current opacity-20")}
        />
        <Sparkline
          values={costValues}
          label="Cost"
          strokeClass="stroke-amber-600/80 dark:stroke-amber-400/80"
          fillClass="fill-amber-500/15"
        />
      </div>
    </div>
  );
}
