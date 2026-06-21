"use client";

import { Clock, Coins, Trophy } from "lucide-react";

import { cn, formatCostUsd } from "@/lib/utils";
import type { ColumnState } from "./compare-types";

function computeHighlights(columns: ColumnState[]) {
  const ran = columns.filter((c) => c.status !== "idle");
  const done = ran.filter((c) => c.status === "done" && c.latencyMs !== undefined);
  const withCost = done.filter((c) => c.usage?.costUsd !== undefined);

  let fastest: ColumnState | null = null;
  let cheapest: ColumnState | null = null;

  for (const col of done) {
    if (!fastest || (col.latencyMs ?? Infinity) < (fastest.latencyMs ?? Infinity)) {
      fastest = col;
    }
  }
  for (const col of withCost) {
    const cost = col.usage?.costUsd ?? Infinity;
    const best = cheapest?.usage?.costUsd ?? Infinity;
    if (cost < best) cheapest = col;
  }

  const errors = ran.filter((c) => c.status === "error").length;
  const success = ran.filter((c) => c.status === "done").length;

  return { fastest, cheapest, success, errors, total: ran.length };
}

export function CompareSummaryBar({
  columns,
  className,
}: {
  columns: ColumnState[];
  className?: string;
}) {
  const { fastest, cheapest, success, errors, total } = computeHighlights(columns);
  if (total === 0) return null;

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border/50 bg-linear-to-r from-brand-subtle/30 via-background to-background px-4 py-2.5 text-xs shadow-sm",
        className,
      )}
    >
      <span className="font-semibold uppercase tracking-wide text-muted-foreground">
        Summary
      </span>
      {fastest && (
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <Trophy className="size-3.5 text-brand-strong" />
          <span className="text-muted-foreground">Fastest:</span>
          <span className="font-medium">{fastest.label}</span>
          <span className="text-muted-foreground">({Math.round(fastest.latencyMs!)} ms)</span>
        </span>
      )}
      {cheapest && (
        <span className="inline-flex items-center gap-1.5 text-foreground">
          <Coins className="size-3.5 text-brand-strong" />
          <span className="text-muted-foreground">Cheapest:</span>
          <span className="font-medium">{cheapest.label}</span>
          <span className="font-semibold text-brand-strong">
            {formatCostUsd(cheapest.usage?.costUsd ?? null)}
          </span>
        </span>
      )}
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Clock className="size-3.5" />
        {success}/{total} succeeded
        {errors > 0 && (
          <span className="text-destructive">· {errors} failed</span>
        )}
      </span>
    </div>
  );
}

export function getColumnHighlights(columns: ColumnState[]) {
  const { fastest, cheapest } = computeHighlights(columns);
  return {
    fastestModel: fastest?.model ?? null,
    cheapestModel: cheapest?.model ?? null,
  };
}
