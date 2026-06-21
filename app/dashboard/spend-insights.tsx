"use client";

import { Asterisk, Flame, Sparkles, type LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn, formatCostUsd } from "@/lib/utils";
import type { AnalyticsResponse } from "./analytics-charts";
import {
  GovernanceDataRow,
  GovernanceDataTable,
  GovernanceStatusPill,
  GovernanceTimeCell,
  GovernanceTypeIcon,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "./cost-governance/governance-table-primitives";

const numberFormatter = new Intl.NumberFormat();

const PROVIDER_META: Record<
  string,
  { icon: LucideIcon; label: string; iconClassName?: string }
> = {
  openai: {
    icon: Sparkles,
    label: "OpenAI",
    iconClassName: "text-emerald-600 dark:text-emerald-400",
  },
  anthropic: {
    icon: Asterisk,
    label: "Anthropic",
    iconClassName: "text-orange-600 dark:text-orange-400",
  },
};

function ProviderTypeCell({ provider }: { provider: string }) {
  const meta = PROVIDER_META[provider] ?? {
    icon: Sparkles,
    label: provider,
  };

  return (
    <GovernanceTypeIcon
      icon={meta.icon}
      className={meta.iconClassName}
    />
  );
}

function ModelCell({
  model,
  provider,
}: {
  model: string;
  provider: string;
}) {
  const meta = PROVIDER_META[provider];

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/40 text-[11px] font-semibold text-muted-foreground">
        {model.slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="max-w-[180px] truncate font-mono text-sm font-medium text-foreground">
            {model}
          </span>
          {meta ? (
            <span className="rounded-full border border-border/60 bg-muted/30 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {meta.label}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function SpendInsights({ data }: { data: AnalyticsResponse }) {
  const { expensive } = data;
  const topCost = expensive[0]?.cost_usd ?? null;

  return (
    <Card className="gap-0 overflow-hidden border-border/60 bg-card py-0 shadow-sm">
      <CardContent className="px-4 py-3.5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-2">
            <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Flame className="size-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Most expensive requests
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                Top 10 single calls by cost — catch runaway prompts before they
                compound
              </p>
            </div>
          </div>

          {topCost != null ? (
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Highest call
              </span>
              <span className="text-lg font-bold tabular-nums leading-none tracking-tight text-foreground">
                {formatCostUsd(topCost)}
              </span>
            </div>
          ) : null}
        </div>
      </CardContent>

      <div className="border-t border-border/60">
        <GovernanceDataTable
          embedded
          isEmpty={expensive.length === 0}
          emptyMessage="No requests in this range."
          head={
            <>
              <TableHead className={governanceTableHeadClass}>Type</TableHead>
              <TableHead className={governanceTableHeadClass}>Time</TableHead>
              <TableHead className={governanceTableHeadClass}>Model</TableHead>
              <TableHead className={governanceTableHeadClass}>Status</TableHead>
              <TableHead className={cn(governanceTableHeadClass, "text-right")}>
                Tokens
              </TableHead>
              <TableHead className={cn(governanceTableHeadClass, "text-right")}>
                Latency
              </TableHead>
              <TableHead className={cn(governanceTableHeadClass, "text-right")}>
                Cost
              </TableHead>
            </>
          }
        >
          {expensive.map((row) => (
            <GovernanceDataRow key={row.id}>
              <TableCell className={governanceTableCellClass}>
                <ProviderTypeCell provider={row.provider} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <GovernanceTimeCell iso={row.started_at} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <ModelCell model={row.model} provider={row.provider} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <GovernanceStatusPill
                  label={row.status === "ok" ? "OK" : "Error"}
                  tone={row.status === "ok" ? "success" : "danger"}
                />
              </TableCell>
              <TableCell
                className={cn(
                  governanceTableCellClass,
                  "text-right font-mono text-sm tabular-nums text-foreground",
                )}
              >
                {numberFormatter.format(row.total_tokens)}
              </TableCell>
              <TableCell
                className={cn(
                  governanceTableCellClass,
                  "text-right font-mono text-sm tabular-nums text-muted-foreground",
                )}
              >
                {numberFormatter.format(row.latency_ms)} ms
              </TableCell>
              <TableCell
                className={cn(
                  governanceTableCellClass,
                  "text-right font-mono text-sm font-semibold tabular-nums text-foreground",
                )}
              >
                {formatCostUsd(row.cost_usd)}
              </TableCell>
            </GovernanceDataRow>
          ))}
        </GovernanceDataTable>
      </div>
    </Card>
  );
}
