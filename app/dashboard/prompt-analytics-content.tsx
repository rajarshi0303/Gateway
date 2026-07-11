"use client";

import { useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  ChevronUp,
  Clock,
  Coins,
  Layers,
  MessageSquareText,
  Minus,
  ScanSearch,
  Search,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
  Trophy,
  TriangleAlert,
  X,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import type { AnalyticsFilters } from "@/components/dashboard/analytics-filter-toolbar";
import { DashboardAlert } from "@/components/dashboard/page-alert";
import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

// ── Table primitives (aligned with governance / spend-insights tables) ────────

const promptTableHeadClass =
  "h-11 px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:pl-5 last:pr-5";

const promptTableCellClass =
  "px-4 py-3.5 align-middle first:pl-5 last:pr-5";

const dialogTableHeadClass =
  "h-9 px-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground first:pl-3 last:pr-3";

const dialogTableCellClass =
  "px-2.5 py-2.5 align-middle text-xs first:pl-3 last:pr-3";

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

type RateTone = "success" | "warning" | "danger" | "neutral";

function rateTone(
  value: number | null,
  kind: "success" | "failure" | "hallucination",
): RateTone {
  if (value == null) return "neutral";
  if (kind === "success") {
    if (value >= 95) return "success";
    if (value >= 80) return "warning";
    return "danger";
  }
  if (value >= 10) return "danger";
  if (value >= 3) return "warning";
  return "neutral";
}

const RATE_TONE_CLASS: Record<RateTone, string> = {
  success:
    "bg-muted/60 text-foreground ring-border/50",
  warning:
    "bg-amber-500/8 text-amber-700 ring-amber-500/15 dark:text-amber-400",
  danger: "bg-destructive/10 text-destructive ring-destructive/20",
  neutral: "bg-muted/60 text-muted-foreground ring-border/40",
};

function RatePill({
  value,
  kind,
}: {
  value: number | null;
  kind: "success" | "failure" | "hallucination";
}) {
  const label = formatRate(value);
  const tone = rateTone(value, kind);
  return (
    <span
      className={cn(
        "inline-flex min-w-[2.75rem] items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ring-1 ring-inset",
        RATE_TONE_CLASS[tone],
      )}
    >
      {label}
    </span>
  );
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
      <Badge className="h-5 rounded-md border-brand-border/50 bg-brand-subtle px-1.5 text-[10px] font-semibold uppercase tracking-wide text-brand-strong shadow-none">
        new
      </Badge>
    );
  }
  if (trend === "flat" || trendPct == null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-muted/50 px-1.5 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border/40">
        <Minus className="size-3" /> flat
      </span>
    );
  }
  const up = trend === "up";
  const Icon = up ? TrendingUp : TrendingDown;
  const tone = up
    ? "bg-muted/60 text-foreground ring-border/50"
    : "bg-destructive/10 text-destructive ring-destructive/20";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ring-1 ring-inset",
        tone,
      )}
    >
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
      <span className="flex min-w-0 items-center gap-2">
        <span
          className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-brand-strong"
          title={r.name}
        >
          {r.name}
        </span>
        <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-brand-strong/70" />
      </span>
    ),
  },
  {
    key: "usage",
    label: "Usage",
    align: "right",
    render: (r) => (
      <span className="inline-flex items-center justify-end gap-2">
        <span className="text-sm font-medium tabular-nums text-foreground">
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
    render: (r) => (
      <span className="text-sm tabular-nums text-foreground">
        {formatAvgCost(r.avg_cost)}
      </span>
    ),
  },
  {
    key: "avg_latency_ms",
    label: "Avg Latency",
    align: "right",
    render: (r) => (
      <span className="text-sm tabular-nums text-muted-foreground">
        {formatLatency(r.avg_latency_ms)}
      </span>
    ),
  },
  {
    key: "quality_score",
    label: "Quality",
    align: "right",
    render: (r) => (
      <span className="text-sm font-medium tabular-nums text-foreground">
        {formatQuality(r.quality_score)}
      </span>
    ),
  },
  {
    key: "success_rate",
    label: "Success",
    align: "right",
    render: (r) => <RatePill value={r.success_rate} kind="success" />,
  },
  {
    key: "failure_rate",
    label: "Failure",
    align: "right",
    render: (r) => <RatePill value={r.failure_rate} kind="failure" />,
  },
  {
    key: "hallucination_rate",
    label: "Hallucination",
    align: "right",
    render: (r) => (
      <RatePill value={r.hallucination_rate} kind="hallucination" />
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
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return prompts;
    return prompts.filter((p) => p.name.toLowerCase().includes(q));
  }, [prompts, search]);

  const rows = useMemo(
    () => sortRows(filtered, sortKey, sortDir),
    [filtered, sortKey, sortDir],
  );

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  return (
    <Card className="axion-card gap-0 overflow-hidden border-border/60 py-0 shadow-sm">
      <CardContent className="flex flex-col gap-0 p-0">
        <div className="flex flex-col gap-3 border-b border-border/60 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-subtle/70 text-brand-strong ring-1 ring-brand-border/40">
              <MessageSquareText className="size-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                All prompts
              </p>
              <p className="text-[11px] text-muted-foreground">
                {numberFormatter.format(prompts.length)} tracked · click a row to
                compare versions
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter prompts…"
              className="h-8 bg-background/80 pl-8 pr-8 text-xs"
              aria-label="Filter prompts"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Clear filter"
              >
                <X className="size-3.5" />
              </button>
            ) : null}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <Search className="size-4 text-muted-foreground/60" />
            <p className="text-sm font-medium text-foreground">
              No prompts match &ldquo;{search.trim()}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setSearch("")}
              className="text-xs font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
            >
              Clear filter
            </button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border/60 hover:bg-transparent">
                {COLUMNS.map((col) => {
                  const active = col.key === sortKey;
                  return (
                    <TableHead
                      key={col.key}
                      className={cn(
                        promptTableHeadClass,
                        col.align === "right" && "text-right",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-1 py-0.5 transition-colors hover:text-foreground",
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
                  className="group cursor-pointer border-border/40 transition-colors hover:bg-brand-subtle/30 focus-visible:bg-brand-subtle/40 focus-visible:outline-none"
                  title="View version breakdown"
                >
                  {COLUMNS.map((col) => (
                    <TableCell
                      key={col.key}
                      className={cn(
                        promptTableCellClass,
                        col.align === "right" && "text-right",
                        col.key === "name" && "max-w-[18rem]",
                      )}
                    >
                      {col.render(row)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

// ── Leaderboards ─────────────────────────────────────────────────────────────

type Leaderboard = {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  iconClassName: string;
  rows: PromptMetrics[];
  metricLabel: string;
  metric: (row: PromptMetrics) => string;
};

const RANK_CLASS: Record<number, string> = {
  0: "bg-brand-subtle/80 text-brand-strong font-semibold",
  1: "bg-muted/80 text-foreground font-medium",
  2: "bg-muted/50 text-muted-foreground font-medium",
};

function LeaderboardCard({
  board,
  onSelect,
}: {
  board: Leaderboard;
  onSelect?: (name: string) => void;
}) {
  const Icon = board.icon;
  return (
    <Card className="axion-card group/card gap-0 border-border/60 py-0 shadow-sm transition-shadow hover:shadow-md">
      <CardContent className="flex flex-col gap-0 p-0">
        <div className="flex items-start justify-between gap-3 border-b border-border/60 px-4 py-3.5">
          <div className="flex min-w-0 items-start gap-2">
            <div
              className={cn(
                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md ring-1 ring-inset ring-black/5 dark:ring-white/10",
                board.iconClassName,
              )}
            >
              <Icon className="size-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {board.title}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                {board.subtitle}
              </p>
            </div>
          </div>
          {board.rows[0] ? (
            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Top
              </span>
              <span className="text-sm font-bold tabular-nums leading-none text-foreground">
                {board.metric(board.rows[0])}
              </span>
            </div>
          ) : null}
        </div>

        {board.rows.length === 0 ? (
          <p className="px-4 py-6 text-center text-xs text-muted-foreground">
            No data yet.
          </p>
        ) : (
          <ol className="flex flex-col divide-y divide-border/40">
            {board.rows.map((row, i) => (
              <li key={row.name}>
                <button
                  type="button"
                  onClick={() => onSelect?.(row.name)}
                  disabled={!onSelect}
                  className={cn(
                    "flex w-full items-center gap-2.5 px-4 py-2.5 text-left transition-colors",
                    onSelect &&
                      "cursor-pointer hover:bg-brand-subtle/30 focus-visible:bg-brand-subtle/40 focus-visible:outline-none",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-md text-[10px] tabular-nums",
                      RANK_CLASS[i] ?? "text-muted-foreground",
                    )}
                  >
                    {i + 1}
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate text-xs text-foreground transition-colors group-hover/card:text-brand-strong"
                    title={row.name}
                  >
                    {row.name}
                  </span>
                  <span className="shrink-0 text-xs font-medium tabular-nums text-foreground">
                    {board.metric(row)}
                  </span>
                  {onSelect ? (
                    <ChevronRight className="size-3 shrink-0 text-muted-foreground/0 transition-all group-hover/card:text-muted-foreground/60" />
                  ) : null}
                </button>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function Leaderboards({
  data,
  onSelect,
}: {
  data: PromptAnalytics;
  onSelect: (name: string) => void;
}) {
  const performanceBoards: Leaderboard[] = [
    {
      title: "Most used",
      subtitle: "Highest request volume",
      icon: Trophy,
      iconClassName:
        "bg-brand-subtle/70 text-brand-strong ring-1 ring-brand-border/40",
      rows: data.top_prompts,
      metricLabel: "Usage",
      metric: (r) => numberFormatter.format(r.usage),
    },
    {
      title: "Slowest",
      subtitle: "Highest average latency",
      icon: Clock,
      iconClassName: "bg-muted/60 text-muted-foreground ring-1 ring-border/50",
      rows: data.slowest_prompts,
      metricLabel: "Avg latency",
      metric: (r) => formatLatency(r.avg_latency_ms),
    },
    {
      title: "Most expensive",
      subtitle: "Highest total spend",
      icon: Coins,
      iconClassName:
        "bg-amber-500/8 text-amber-700 ring-1 ring-amber-500/15 dark:text-amber-400",
      rows: data.most_expensive_prompts,
      metricLabel: "Total cost",
      metric: (r) => formatCostUsd(r.total_cost),
    },
  ];

  const riskBoards: Leaderboard[] = [
    {
      title: "Highest failure rate",
      subtitle: "Prompts with the most errors",
      icon: TriangleAlert,
      iconClassName: "bg-destructive/10 text-destructive ring-1 ring-destructive/20",
      rows: data.highest_failure_prompts,
      metricLabel: "Failure rate",
      metric: (r) => formatRate(r.failure_rate),
    },
    {
      title: "Highest hallucination rate",
      subtitle: "Prompts flagged for hallucinations",
      icon: ScanSearch,
      iconClassName: "bg-destructive/10 text-destructive ring-1 ring-destructive/20",
      rows: data.highest_hallucination_prompts,
      metricLabel: "Hallucination rate",
      metric: (r) => formatRate(r.hallucination_rate),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {performanceBoards.map((board) => (
          <LeaderboardCard
            key={board.title}
            board={board}
            onSelect={onSelect}
          />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {riskBoards.map((board) => (
          <LeaderboardCard
            key={board.title}
            board={board}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

// ── Version drilldown ────────────────────────────────────────────────────────

const VERSION_COLUMNS: {
  label: string;
  shortLabel?: string;
  align: "left" | "right";
  render: (row: PromptVersionMetrics) => React.ReactNode;
}[] = [
  {
    label: "Version",
    align: "left",
    render: (r) => (
      <span className="text-xs font-medium text-foreground">
        {r.version.trim() === "" ? (
          <span className="text-muted-foreground">(unversioned)</span>
        ) : (
          r.version
        )}
      </span>
    ),
  },
  {
    label: "Usage",
    align: "right",
    render: (r) => (
      <span className="inline-flex flex-col items-end gap-0.5">
        <span className="text-xs font-medium tabular-nums">
          {numberFormatter.format(r.usage)}
        </span>
        <UsageTrend trend={r.trend} trendPct={r.trend_pct} />
      </span>
    ),
  },
  {
    label: "Avg Cost",
    shortLabel: "Cost",
    align: "right",
    render: (r) => (
      <span className="text-xs tabular-nums text-foreground">
        {formatAvgCost(r.avg_cost)}
      </span>
    ),
  },
  {
    label: "Avg Latency",
    shortLabel: "Latency",
    align: "right",
    render: (r) => (
      <span className="text-xs tabular-nums text-muted-foreground">
        {formatLatency(r.avg_latency_ms)}
      </span>
    ),
  },
  {
    label: "Quality",
    align: "right",
    render: (r) => (
      <span className="text-xs font-medium tabular-nums">
        {formatQuality(r.quality_score)}
      </span>
    ),
  },
  {
    label: "Success",
    align: "right",
    render: (r) => <RatePill value={r.success_rate} kind="success" />,
  },
  {
    label: "Failure",
    align: "right",
    render: (r) => <RatePill value={r.failure_rate} kind="failure" />,
  },
  {
    label: "Hallucination",
    shortLabel: "Halluc.",
    align: "right",
    render: (r) => (
      <RatePill value={r.hallucination_rate} kind="hallucination" />
    ),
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
      <DialogContent className="flex max-h-[min(90vh,48rem)] w-[calc(100vw-2rem)] max-w-5xl flex-col gap-0 overflow-hidden p-0 sm:max-w-5xl">
        <DialogHeader className="shrink-0 border-b border-border/60 px-4 py-4 sm:px-5">
          <div className="flex items-start gap-3 pr-8">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle shadow-sm">
              <MessageSquareText className="size-4 text-brand-strong" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="truncate text-base leading-snug">
                  {promptName}
                </DialogTitle>
                {!isPending && !isError && versions.length > 0 ? (
                  <Badge
                    variant="outline"
                    className="shrink-0 rounded-md text-[11px] font-medium"
                  >
                    {versions.length} version{versions.length === 1 ? "" : "s"}
                  </Badge>
                ) : null}
              </div>
              <DialogDescription className="mt-1 text-xs leading-relaxed">
                Version breakdown by{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                  prompt_version
                </code>{" "}
                for the selected range and filters.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-hidden px-3 py-3 sm:px-4">
          {isPending ? (
            <div className="flex flex-col gap-2 px-2 py-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-11 w-full rounded-lg" />
              ))}
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-muted-foreground">
              <TriangleAlert className="size-4 text-destructive" />
              Couldn&apos;t load version data. Try again shortly.
            </div>
          ) : versions.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <div className="flex size-10 items-center justify-center rounded-xl border border-border/60 bg-muted/40">
                <Sparkles className="size-4 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                No version data
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                Requests for this prompt don&apos;t carry a{" "}
                <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                  prompt_version
                </code>{" "}
                tag.
              </p>
            </div>
          ) : (
            <div className="max-h-[min(52vh,28rem)] overflow-auto rounded-lg border border-border/60">
              <table className="w-full min-w-[38rem] caption-bottom text-sm">
                <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm [&_tr]:border-b">
                  <tr className="border-border/60 hover:bg-transparent">
                    {VERSION_COLUMNS.map((col) => (
                      <th
                        key={col.label}
                        className={cn(
                          dialogTableHeadClass,
                          col.align === "right" && "text-right",
                        )}
                      >
                        {col.shortLabel ?? col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="[&_tr:last-child]:border-0">
                  {versions.map((row) => (
                    <tr
                      key={row.version || "(unversioned)"}
                      className="border-b border-border/40 transition-colors hover:bg-muted/30"
                    >
                      {VERSION_COLUMNS.map((col) => (
                        <td
                          key={col.label}
                          className={cn(
                            dialogTableCellClass,
                            col.align === "right" && "text-right",
                          )}
                        >
                          {col.render(row)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
            ? "bg-muted/60 text-muted-foreground ring-1 ring-border/50"
            : reqDeltaPct >= 0
              ? "bg-brand-subtle/70 text-brand-strong ring-1 ring-brand-border/40"
              : "bg-destructive/10 text-destructive ring-1 ring-destructive/20"
        }
        hint={requestsHint}
      />
      <MetricOverviewCard
        label="Prompt tag coverage"
        value={totals.coverage_pct == null ? "N/A" : `${Math.round(totals.coverage_pct)}%`}
        icon={Tag}
        iconClassName="bg-brand-subtle/50 text-brand ring-1 ring-brand-border/35"
        progress={totals.coverage_pct ?? undefined}
        progressClassName="bg-brand"
        hint={`${numberFormatter.format(totals.tagged)} tagged · ${numberFormatter.format(totals.untagged)} untagged`}
      />
      <MetricOverviewCard
        label="Tracked prompts"
        value={numberFormatter.format(data.prompts.length)}
        icon={Layers}
        iconClassName="bg-muted/60 text-muted-foreground ring-1 ring-border/50"
        hint="Distinct prompt_name tags in this window"
      />
    </div>
  );
}

// ── Empty / error / skeleton states ──────────────────────────────────────────

function PromptAnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-5">
        <div className="border-b border-border/60 pb-3">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="mt-1.5 h-2.5 w-56" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[88px] rounded-xl" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-5">
        <div className="border-b border-border/60 pb-3">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="mt-1.5 h-2.5 w-72" />
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
      <div className="flex flex-col gap-5">
        <div className="border-b border-border/60 pb-3">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="mt-1.5 h-2.5 w-64" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ hasTraffic }: { hasTraffic: boolean }) {
  return (
    <Card className="axion-card overflow-hidden border-border/60 border-dashed shadow-sm">
      <CardContent className="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl border border-brand-border/50 bg-linear-to-br from-brand-subtle via-brand-subtle/60 to-background shadow-sm">
          <Tag className="size-5 text-brand-strong" />
        </div>
        <div className="flex max-w-md flex-col gap-1.5">
          <p className="text-sm font-semibold text-foreground">
            No prompt-tagged requests in this window
          </p>
          {hasTraffic ? (
            <p className="text-xs leading-relaxed text-muted-foreground">
              You have traffic in this range, but none of it carries a prompt
              tag. Add{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                metadata.prompt_name
              </code>{" "}
              and{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px]">
                metadata.prompt_version
              </code>{" "}
              to your requests to track prompts here.
            </p>
          ) : (
            <p className="text-xs leading-relaxed text-muted-foreground">
              Prompt metrics appear here once tagged requests land in this
              range.
            </p>
          )}
        </div>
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
    <DashboardPage>
      <DashboardPageBody>
        <DashboardPageFrame width="full">
          {isError ? (
            <DashboardAlert>
              Couldn&apos;t load prompt analytics. Refresh or try again shortly.
            </DashboardAlert>
          ) : isPending || !data ? (
            <PromptAnalyticsSkeleton />
          ) : (
            <div
              className={cn(
                "flex flex-col gap-10 transition-opacity duration-200",
                isFetching && "opacity-60",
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
                    description="Top prompts by usage, latency, cost, and reliability signals."
                  >
                    <Leaderboards data={data} onSelect={setSelectedPrompt} />
                  </AnalyticsSection>
                </>
              )}
            </div>
          )}
        </DashboardPageFrame>
      </DashboardPageBody>

      <VersionDrilldown
        promptName={selectedPrompt}
        range={range}
        filters={filters}
        onClose={() => setSelectedPrompt(null)}
      />
    </DashboardPage>
  );
}
