"use client";

import { useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ChevronDown,
  ChevronsUpDown,
  ChevronUp,
  Clock,
  Coins,
  Layers,
  Minus,
  ScanSearch,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
  Trophy,
  TriangleAlert,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import type { AnalyticsFilters } from "@/components/dashboard/analytics-filter-toolbar";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatCostUsd } from "@/lib/utils";
import {
  promptAnalyticsResponseSchema,
  type PromptAnalytics,
  type PromptMetrics,
  type PromptVersionMetrics,
} from "@/lib/validations/prompt-analytics";
import { useAnalyticsData } from "./analytics-data-provider";
import { AnalyticsSection } from "./analytics-section";

// ── Data fetching ────────────────────────────────────────────────────────────

async function fetchPromptAnalytics(
  range: string,
  filters: AnalyticsFilters,
  promptName?: string,
): Promise<PromptAnalytics> {
  const params = new URLSearchParams({ range });
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  if (promptName) params.set("prompt_name", promptName);
  const res = await fetch(`/api/prompt-analytics?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load prompt analytics.");
  const parsed = promptAnalyticsResponseSchema.safeParse(await res.json());
  if (!parsed.success) throw new Error("Malformed prompt analytics response.");
  return parsed.data.data;
}

// ── Formatting ─────────────────────────────────────────────────────────────

const numberFormatter = new Intl.NumberFormat();

// Nulls render as N/A / "—" — never 0 (a null metric means "not applicable").
function formatQuality(value: number | null): string {
  return value == null ? "N/A" : String(Math.round(value));
}

function formatRate(value: number | null): string {
  return value == null ? "N/A" : `${value}%`;
}

function formatLatency(value: number | null): string {
  if (value == null) return "N/A";
  if (value < 1000) return `${Math.round(value)}ms`;
  return `${(value / 1000).toFixed(1)}s`;
}

function formatAvgCost(value: number | null): string {
  return value == null ? "N/A" : formatCostUsd(value);
}

// ── Usage trend badge ────────────────────────────────────────────────────────
// Follows the house convention: up = green ↑, down = red ↓ (with |pct|%),
// flat = neutral, new = "new" badge (no percentage).
function UsageTrend({
  trend,
  trendPct,
}: {
  trend: PromptMetrics["trend"];
  trendPct: number | null;
}) {
  if (trend === "new") {
    return (
      <span className="inline-flex items-center rounded-full bg-brand-subtle px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-strong ring-1 ring-brand-border/40">
        new
      </span>
    );
  }
  if (trend === "flat" || trendPct == null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="size-3" /> flat
      </span>
    );
  }
  const up = trend === "up";
  const Icon = up ? TrendingUp : TrendingDown;
  const tone = up
    ? "text-emerald-600 dark:text-emerald-400"
    : "text-red-600 dark:text-red-400";
  return (
    <span className={cn("inline-flex items-center gap-1 text-xs font-medium", tone)}>
      <Icon className="size-3" />
      {Math.abs(trendPct)}%
    </span>
  );
}

// ── Prompt table ─────────────────────────────────────────────────────────────

type SortKey =
  | "name"
  | "usage"
  | "avg_cost"
  | "avg_latency_ms"
  | "quality_score"
  | "success_rate"
  | "failure_rate"
  | "hallucination_rate";

type SortDir = "asc" | "desc";

type Column = {
  key: SortKey;
  label: string;
  align: "left" | "right";
  render: (row: PromptMetrics) => React.ReactNode;
};

const COLUMNS: Column[] = [
  {
    key: "name",
    label: "Prompt",
    align: "left",
    render: (r) => (
      <span className="font-medium text-foreground" title={r.name}>
        {r.name}
      </span>
    ),
  },
  {
    key: "usage",
    label: "Usage",
    align: "right",
    render: (r) => (
      <span className="inline-flex items-center justify-end gap-2">
        <span className="tabular-nums text-foreground">
          {numberFormatter.format(r.usage)}
        </span>
        <UsageTrend trend={r.trend} trendPct={r.trend_pct} />
      </span>
    ),
  },
  {
    key: "avg_cost",
    label: "Avg Cost",
    align: "right",
    render: (r) => <span className="tabular-nums">{formatAvgCost(r.avg_cost)}</span>,
  },
  {
    key: "avg_latency_ms",
    label: "Avg Latency",
    align: "right",
    render: (r) => (
      <span className="tabular-nums">{formatLatency(r.avg_latency_ms)}</span>
    ),
  },
  {
    key: "quality_score",
    label: "Quality",
    align: "right",
    render: (r) => (
      <span className="tabular-nums">{formatQuality(r.quality_score)}</span>
    ),
  },
  {
    key: "success_rate",
    label: "Success",
    align: "right",
    render: (r) => <span className="tabular-nums">{formatRate(r.success_rate)}</span>,
  },
  {
    key: "failure_rate",
    label: "Failure",
    align: "right",
    render: (r) => <span className="tabular-nums">{formatRate(r.failure_rate)}</span>,
  },
  {
    key: "hallucination_rate",
    label: "Hallucination",
    align: "right",
    render: (r) => (
      <span className="tabular-nums">{formatRate(r.hallucination_rate)}</span>
    ),
  },
];

// Client-side sort. Null numeric metrics always sort last, regardless of
// direction (they are "not applicable", not "smallest").
function sortRows<T extends PromptMetrics | PromptVersionMetrics>(
  rows: T[],
  key: SortKey,
  dir: SortDir,
): T[] {
  const sorted = rows.slice();
  sorted.sort((a, b) => {
    if (key === "name") {
      const an = "name" in a ? a.name : a.version;
      const bn = "name" in b ? b.name : b.version;
      return dir === "asc" ? an.localeCompare(bn) : bn.localeCompare(an);
    }
    const av = a[key];
    const bv = b[key];
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    return dir === "asc" ? av - bv : bv - av;
  });
  return sorted;
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) {
    return <ChevronsUpDown className="size-3 text-muted-foreground/50" />;
  }
  return dir === "asc" ? (
    <ChevronUp className="size-3" />
  ) : (
    <ChevronDown className="size-3" />
  );
}

function PromptTable({
  prompts,
  onSelect,
}: {
  prompts: PromptMetrics[];
  onSelect: (name: string) => void;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("usage");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const rows = useMemo(
    () => sortRows(prompts, sortKey, sortDir),
    [prompts, sortKey, sortDir],
  );

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      // Names default to A→Z; metrics default to highest-first.
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  return (
    <Card className="gap-0 overflow-hidden py-0 shadow-sm">
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {COLUMNS.map((col) => {
                const active = col.key === sortKey;
                return (
                  <TableHead
                    key={col.key}
                    className={cn(
                      "h-9 text-[11px] uppercase tracking-wide text-muted-foreground",
                      col.align === "right" && "text-right",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={cn(
                        "inline-flex items-center gap-1 transition-colors hover:text-foreground",
                        col.align === "right" && "flex-row-reverse",
                        active && "text-foreground",
                      )}
                    >
                      {col.label}
                      <SortIcon active={active} dir={sortDir} />
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.name}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(row.name)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(row.name);
                  }
                }}
                className="cursor-pointer"
                title="View version breakdown"
              >
                {COLUMNS.map((col) => (
                  <TableCell
                    key={col.key}
                    className={cn(
                      "text-xs",
                      col.align === "right" && "text-right",
                      col.key === "name" && "max-w-[16rem] truncate",
                    )}
                  >
                    {col.render(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ── Leaderboards ─────────────────────────────────────────────────────────────

type Leaderboard = {
  title: string;
  icon: LucideIcon;
  iconClassName: string;
  rows: PromptMetrics[];
  metricLabel: string;
  metric: (row: PromptMetrics) => string;
};

function LeaderboardCard({ board }: { board: Leaderboard }) {
  const Icon = board.icon;
  return (
    <Card className="gap-0 py-0 shadow-sm">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex size-7 shrink-0 items-center justify-center rounded-md",
              board.iconClassName,
            )}
          >
            <Icon className="size-3.5" />
          </div>
          <p className="text-sm font-semibold text-foreground">{board.title}</p>
        </div>
        {board.rows.length === 0 ? (
          <p className="py-2 text-xs text-muted-foreground">No data yet.</p>
        ) : (
          <ol className="flex flex-col gap-1.5">
            {board.rows.map((row, i) => (
              <li
                key={row.name}
                className="flex items-center gap-2 text-xs"
              >
                <span className="w-4 shrink-0 text-right tabular-nums text-muted-foreground/70">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-foreground" title={row.name}>
                  {row.name}
                </span>
                <span className="shrink-0 tabular-nums font-medium text-foreground">
                  {board.metric(row)}
                </span>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function Leaderboards({ data }: { data: PromptAnalytics }) {
  const boards: Leaderboard[] = [
    {
      title: "Most used",
      icon: Trophy,
      iconClassName: "bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40",
      rows: data.top_prompts,
      metricLabel: "Usage",
      metric: (r) => numberFormatter.format(r.usage),
    },
    {
      title: "Slowest",
      icon: Clock,
      iconClassName: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
      rows: data.slowest_prompts,
      metricLabel: "Avg latency",
      metric: (r) => formatLatency(r.avg_latency_ms),
    },
    {
      title: "Most expensive",
      icon: Coins,
      iconClassName: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
      rows: data.most_expensive_prompts,
      metricLabel: "Total cost",
      metric: (r) => formatCostUsd(r.total_cost),
    },
    {
      title: "Highest failure rate",
      icon: TriangleAlert,
      iconClassName: "bg-red-500/10 text-red-600 dark:text-red-400",
      rows: data.highest_failure_prompts,
      metricLabel: "Failure rate",
      metric: (r) => formatRate(r.failure_rate),
    },
    {
      title: "Highest hallucination rate",
      icon: ScanSearch,
      iconClassName: "bg-red-500/10 text-red-600 dark:text-red-400",
      rows: data.highest_hallucination_prompts,
      metricLabel: "Hallucination rate",
      metric: (r) => formatRate(r.hallucination_rate),
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {boards.map((board) => (
        <LeaderboardCard key={board.title} board={board} />
      ))}
    </div>
  );
}

// ── Version drilldown ────────────────────────────────────────────────────────

const VERSION_COLUMNS: {
  label: string;
  align: "left" | "right";
  render: (row: PromptVersionMetrics) => React.ReactNode;
}[] = [
  {
    label: "Version",
    align: "left",
    render: (r) => (
      <span className="font-medium text-foreground">
        {r.version.trim() === "" ? "(unversioned)" : r.version}
      </span>
    ),
  },
  {
    label: "Usage",
    align: "right",
    render: (r) => (
      <span className="inline-flex items-center justify-end gap-2">
        <span className="tabular-nums">{numberFormatter.format(r.usage)}</span>
        <UsageTrend trend={r.trend} trendPct={r.trend_pct} />
      </span>
    ),
  },
  { label: "Avg Cost", align: "right", render: (r) => formatAvgCost(r.avg_cost) },
  {
    label: "Avg Latency",
    align: "right",
    render: (r) => formatLatency(r.avg_latency_ms),
  },
  { label: "Quality", align: "right", render: (r) => formatQuality(r.quality_score) },
  { label: "Success", align: "right", render: (r) => formatRate(r.success_rate) },
  { label: "Failure", align: "right", render: (r) => formatRate(r.failure_rate) },
  {
    label: "Hallucination",
    align: "right",
    render: (r) => formatRate(r.hallucination_rate),
  },
];

function VersionDrilldown({
  promptName,
  range,
  filters,
  onClose,
}: {
  promptName: string | null;
  range: string;
  filters: AnalyticsFilters;
  onClose: () => void;
}) {
  const { data, isPending, isError } = useQuery({
    queryKey: ["prompt-analytics", range, filters, promptName],
    queryFn: () => fetchPromptAnalytics(range, filters, promptName ?? undefined),
    enabled: promptName != null,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const versions = useMemo(
    () => (data ? sortRows(data.versions, "usage", "desc") : []),
    [data],
  );

  return (
    <Dialog
      open={promptName != null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-[calc(100%-2rem)] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="truncate pr-8">{promptName}</DialogTitle>
          <DialogDescription>
            Version comparison across <code className="font-mono">prompt_version</code>{" "}
            for the selected range and filters.
          </DialogDescription>
        </DialogHeader>

        {isPending ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full rounded-md" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <TriangleAlert className="size-3.5" />
            Couldn&apos;t load version data. Try again shortly.
          </div>
        ) : versions.length === 0 ? (
          <div className="flex items-center gap-2 py-6 text-xs text-muted-foreground">
            <Sparkles className="size-3.5" />
            No version data — requests for this prompt don&apos;t carry a{" "}
            <code className="font-mono">prompt_version</code> tag.
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {VERSION_COLUMNS.map((col) => (
                    <TableHead
                      key={col.label}
                      className={cn(
                        "h-9 text-[11px] uppercase tracking-wide text-muted-foreground",
                        col.align === "right" && "text-right",
                      )}
                    >
                      {col.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {versions.map((row) => (
                  <TableRow key={row.version || "(unversioned)"} className="hover:bg-muted/40">
                    {VERSION_COLUMNS.map((col) => (
                      <TableCell
                        key={col.label}
                        className={cn(
                          "text-xs tabular-nums",
                          col.align === "right" && "text-right",
                        )}
                      >
                        {col.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── KPI header ───────────────────────────────────────────────────────────────

function KpiHeader({ data }: { data: PromptAnalytics }) {
  const { totals } = data;
  const reqDeltaPct =
    totals.requests_prev > 0
      ? ((totals.requests - totals.requests_prev) / totals.requests_prev) * 100
      : null;

  const requestsHint =
    reqDeltaPct == null
      ? "No prior period to compare"
      : `${reqDeltaPct >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(reqDeltaPct))}% vs previous period (${numberFormatter.format(totals.requests_prev)})`;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <MetricOverviewCard
        label="Total requests"
        value={numberFormatter.format(totals.requests)}
        icon={Activity}
        iconClassName={
          reqDeltaPct == null
            ? "bg-muted/60 text-muted-foreground"
            : reqDeltaPct >= 0
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-red-500/10 text-red-600 dark:text-red-400"
        }
        hint={requestsHint}
      />
      <MetricOverviewCard
        label="Prompt tag coverage"
        value={totals.coverage_pct == null ? "N/A" : `${Math.round(totals.coverage_pct)}%`}
        icon={Tag}
        iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
        progress={totals.coverage_pct ?? undefined}
        progressClassName="bg-violet-500"
        hint={`${numberFormatter.format(totals.tagged)} tagged · ${numberFormatter.format(totals.untagged)} untagged`}
      />
      <MetricOverviewCard
        label="Tracked prompts"
        value={numberFormatter.format(data.prompts.length)}
        icon={Layers}
        iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
        hint="Distinct prompt_name tags in this window"
      />
    </div>
  );
}

// ── Empty / error / skeleton states ──────────────────────────────────────────

function PromptAnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-[76px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-40 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function EmptyState({ hasTraffic }: { hasTraffic: boolean }) {
  return (
    <Card className="border-border/60 shadow-sm">
      <CardContent className="flex flex-col items-center gap-2 px-6 py-12 text-center">
        <div className="flex size-9 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground">
          <Tag className="size-4" />
        </div>
        <p className="text-sm font-medium text-foreground">
          No prompt-tagged requests in this window
        </p>
        {hasTraffic ? (
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            You have traffic in this range, but none of it carries a prompt tag.
            Add <code className="font-mono">metadata.prompt_name</code> and{" "}
            <code className="font-mono">metadata.prompt_version</code> to your
            requests to track prompts here.
          </p>
        ) : (
          <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
            Prompt metrics appear here once tagged requests land in this range.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

// ── Main content ─────────────────────────────────────────────────────────────

/**
 * Prompt Analytics — usage, cost, quality, and reliability grouped by the
 * prompt_name / prompt_version metadata tags. Reacts to the shared range +
 * filter toolbar (via useAnalyticsData) and fetches /api/prompt-analytics,
 * keyed identically to the other analytics queries so a range/filter change
 * refetches. Clicking a prompt refetches with prompt_name set to populate the
 * version drilldown.
 */
export function PromptAnalyticsContent() {
  const { range, filters } = useAnalyticsData();
  const [selectedPrompt, setSelectedPrompt] = useState<string | null>(null);

  const { data, isPending, isError, isFetching } = useQuery({
    queryKey: ["prompt-analytics", range, filters],
    queryFn: () => fetchPromptAnalytics(range, filters),
    placeholderData: keepPreviousData,
    // Prompt aggregates change slowly; treat them as fresh for 5 minutes so
    // navigating away and back reuses the cached result instead of recomputing.
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  return (
    <main className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
          {isError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              Couldn&apos;t load prompt analytics. Refresh or try again shortly.
            </div>
          ) : isPending || !data ? (
            <PromptAnalyticsSkeleton />
          ) : (
            <div
              className={cn(
                "flex flex-col gap-10 transition-opacity",
                isFetching && "opacity-70",
              )}
            >
              <AnalyticsSection
                id="overview"
                title="Overview"
                description="Prompt usage and tag coverage for the selected range."
              >
                <KpiHeader data={data} />
              </AnalyticsSection>

              {data.prompts.length === 0 ? (
                <EmptyState hasTraffic={data.totals.requests > 0} />
              ) : (
                <>
                  <AnalyticsSection
                    id="prompts"
                    title="Prompts"
                    description="Per-prompt metrics, ranked by usage. Click a row to compare versions."
                  >
                    <PromptTable
                      prompts={data.prompts}
                      onSelect={setSelectedPrompt}
                    />
                  </AnalyticsSection>

                  <AnalyticsSection
                    id="leaderboards"
                    title="Leaderboards"
                    description="Top prompts by usage, latency, cost, failure, and hallucination rate."
                  >
                    <Leaderboards data={data} />
                  </AnalyticsSection>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <VersionDrilldown
        promptName={selectedPrompt}
        range={range}
        filters={filters}
        onClose={() => setSelectedPrompt(null)}
      />
    </main>
  );
}
