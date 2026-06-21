"use client";

import { Asterisk, Sparkles, type LucideIcon } from "lucide-react";

import {
  CardDescription,
  CardTitle,
} from "@/components/ui/card";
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

  return (
    <div>
      <div className="my-4 flex items-start gap-3.5">
        <div className="flex flex-col gap-0.5">
          <CardTitle className="text-[15px] font-semibold text-foreground">
            Most expensive requests
          </CardTitle>
          <CardDescription className="text-xs text-muted-foreground">
            Top 10 single calls by cost — catch runaway prompts before they
            compound.
          </CardDescription>
        </div>
      </div>

      <GovernanceDataTable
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
  );
}
