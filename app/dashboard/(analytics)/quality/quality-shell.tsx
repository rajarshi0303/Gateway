"use client";

import { useState } from "react";
import {
  Boxes,
  Building2,
  Gauge,
  Minus,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { AnalyticsSection } from "../../analytics-section";
import {
  QUALITY_WINDOW_KEYS,
  QUALITY_WINDOW_LABELS,
  type QualityDimensionRow,
  type QualityScores,
  type QualityWindow,
  type QualityWindowKey,
} from "@/lib/validations/quality";

const tableHeadClass =
  "h-10 px-4 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground first:pl-5 last:pr-5";
const tableCellClass =
  "px-4 py-3.5 text-left align-middle first:pl-5 last:pr-5";

type ScoreTone = "excellent" | "good" | "fair" | "poor" | "empty";

function scoreLabel(window: QualityWindow): string {
  return window.score == null ? "—" : window.score.toFixed(1);
}

function scoreTone(score: number | null, insufficient: boolean): ScoreTone {
  if (score == null || insufficient) return "empty";
  if (score >= 90) return "excellent";
  if (score >= 75) return "good";
  if (score >= 60) return "fair";
  return "poor";
}

const SCORE_TONE_STYLES: Record<
  ScoreTone,
  { value: string; progress: string; icon: string }
> = {
  excellent: {
    value: "text-emerald-600 dark:text-emerald-400",
    progress: "bg-emerald-500",
    icon: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  good: {
    value: "text-sky-600 dark:text-sky-400",
    progress: "bg-sky-500",
    icon: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  fair: {
    value: "text-amber-600 dark:text-amber-400",
    progress: "bg-amber-500",
    icon: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  poor: {
    value: "text-red-600 dark:text-red-400",
    progress: "bg-red-500",
    icon: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
  empty: {
    value: "text-muted-foreground",
    progress: "bg-muted-foreground/40",
    icon: "bg-muted/60 text-muted-foreground",
  },
};

function coverageHint(window: QualityWindow): string {
  if (window.sampleCount === 0) return "No requests in this window yet";
  if (window.insufficientData) {
    return `${window.scoredCount} of ${window.sampleCount} scored — not enough data yet`;
  }
  return `${window.scoredCount} of ${window.sampleCount} requests scored`;
}

function coveragePercent(window: QualityWindow): number | undefined {
  if (window.sampleCount === 0) return undefined;
  return (window.scoredCount / window.sampleCount) * 100;
}

function trendHint(window: QualityWindow): string {
  if (window.prevScore == null) return "No prior period to compare";
  return `Previous period: ${window.prevScore.toFixed(1)}`;
}

function TrendBadge({ window }: { window: QualityWindow }) {
  if (window.delta == null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
        <Minus className="size-3" />
        No trend
      </span>
    );
  }

  const positive = window.delta > 0;
  const negative = window.delta < 0;
  const sign = positive ? "+" : "";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
        positive
          ? "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400"
          : negative
            ? "border-red-200/70 bg-red-50 text-red-700 dark:border-red-800/50 dark:bg-red-950/40 dark:text-red-400"
            : "border-border/70 bg-muted/50 text-muted-foreground",
      )}
    >
      {positive ? (
        <TrendingUp className="size-3" />
      ) : negative ? (
        <TrendingDown className="size-3" />
      ) : (
        <Minus className="size-3" />
      )}
      {sign}
      {window.delta.toFixed(1)}
    </span>
  );
}

function WindowSelector({
  value,
  onChange,
  scores,
}: {
  value: QualityWindowKey;
  onChange: (key: QualityWindowKey) => void;
  scores: QualityScores;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {QUALITY_WINDOW_KEYS.map((key) => {
        const window = scores.org[key];
        const active = value === key;
        const tone = scoreTone(window.score, window.insufficientData);
        const styles = SCORE_TONE_STYLES[tone];

        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-pressed={active}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              active
                ? "border-brand-border/70 bg-brand-subtle/40 text-foreground shadow-sm"
                : "border-border/60 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
            )}
          >
            <span>{QUALITY_WINDOW_LABELS[key]}</span>
            <span
              className={cn(
                "tabular-nums font-semibold",
                active ? styles.value : "text-foreground/80",
              )}
            >
              {scoreLabel(window)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type QualityDimension = "model" | "provider" | "feature";

const DIMENSION_CONFIG: Record<
  QualityDimension,
  {
    label: string;
    description: string;
    icon: typeof Boxes;
    nameColumn: string;
  }
> = {
  model: {
    label: "Model",
    description: "Which models produce the highest-quality responses",
    icon: Boxes,
    nameColumn: "Model",
  },
  provider: {
    label: "Provider",
    description: "Quality comparison across upstream providers",
    icon: Building2,
    nameColumn: "Provider",
  },
  feature: {
    label: "Feature",
    description: "Scores grouped by feature metadata tag",
    icon: Tag,
    nameColumn: "Feature",
  },
};

function DimensionSelector({
  value,
  onChange,
  counts,
}: {
  value: QualityDimension;
  onChange: (dimension: QualityDimension) => void;
  counts: Record<QualityDimension, number>;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(DIMENSION_CONFIG) as QualityDimension[]).map((key) => {
        const { label, icon: Icon } = DIMENSION_CONFIG[key];
        const active = value === key;

        return (
          <button
            key={key}
            type="button"
            onClick={() => onChange(key)}
            aria-pressed={active}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              active
                ? "border-brand-border/70 bg-brand-subtle/40 text-foreground shadow-sm"
                : "border-border/60 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
            )}
          >
            <Icon className="size-3.5 shrink-0" />
            {label}
            <span
              className={cn(
                "tabular-nums",
                active ? "text-foreground" : "text-muted-foreground/80",
              )}
            >
              ({counts[key]})
            </span>
          </button>
        );
      })}
    </div>
  );
}

function QualityBreakdownPanel({
  scores,
  windowKey,
}: {
  scores: QualityScores;
  windowKey: QualityWindowKey;
}) {
  const [dimension, setDimension] = useState<QualityDimension>("model");

  const rowsByDimension: Record<QualityDimension, QualityDimensionRow[]> = {
    model: scores.byModel,
    provider: scores.byProvider,
    feature: scores.byFeature,
  };

  const counts: Record<QualityDimension, number> = {
    model: scores.byModel.length,
    provider: scores.byProvider.length,
    feature: scores.byFeature.length,
  };

  const config = DIMENSION_CONFIG[dimension];
  const Icon = config.icon;
  const rows = rowsByDimension[dimension];
  const sorted = rows
    .slice()
    .sort(
      (a, b) =>
        (b[windowKey].score ?? -1) - (a[windowKey].score ?? -1),
    );

  return (
    <Card className="axion-card gap-0 overflow-hidden border-border/60 py-0 shadow-sm">
      <CardContent className="px-0 py-0">
        <div className="flex flex-col gap-4 border-b border-border/50 px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Icon className="size-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-foreground">
                  Quality breakdown
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                  {config.description}
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="w-fit shrink-0 text-[10px]">
              {sorted.length} {sorted.length === 1 ? "row" : "rows"}
            </Badge>
          </div>

          <DimensionSelector
            value={dimension}
            onChange={setDimension}
            counts={counts}
          />
        </div>

        <div key={dimension} className="animate-in fade-in duration-200">
          {sorted.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted/60">
                <Icon className="size-4 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">No data yet</p>
              <p className="max-w-sm text-xs text-muted-foreground">
                {config.label} scores appear here once enough requests are
                sampled in this window.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className={tableHeadClass}>
                    {config.nameColumn}
                  </TableHead>
                  <TableHead className={cn(tableHeadClass, "text-right")}>
                    Score
                  </TableHead>
                  <TableHead className={cn(tableHeadClass, "text-right")}>
                    Trend
                  </TableHead>
                  <TableHead className={cn(tableHeadClass, "text-right")}>
                    Coverage
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((row) => {
                  const w = row[windowKey];
                  const tone = scoreTone(w.score, w.insufficientData);
                  const styles = SCORE_TONE_STYLES[tone];
                  const coverage = coveragePercent(w);

                  return (
                    <TableRow
                      key={row.dimensionValue}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <TableCell className={cn(tableCellClass, "font-medium")}>
                        <span className="line-clamp-1">
                          {row.dimensionValue}
                        </span>
                      </TableCell>
                      <TableCell className={cn(tableCellClass, "text-right")}>
                        <div className="flex flex-col items-end gap-1.5">
                          <span
                            className={cn(
                              "text-sm font-semibold tabular-nums",
                              styles.value,
                            )}
                          >
                            {scoreLabel(w)}
                          </span>
                          {w.score != null && !w.insufficientData ? (
                            <div className="h-1 w-20 overflow-hidden rounded-full bg-[#1C2340]/90 dark:bg-muted">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all duration-500",
                                  styles.progress,
                                )}
                                style={{
                                  width: `${Math.min(Math.max(w.score, 0), 100)}%`,
                                }}
                              />
                            </div>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className={cn(tableCellClass, "text-right")}>
                        <div className="flex justify-end">
                          <TrendBadge window={w} />
                        </div>
                      </TableCell>
                      <TableCell className={cn(tableCellClass, "text-right")}>
                        {w.insufficientData ? (
                          <Badge variant="outline" className="text-[10px]">
                            {w.sampleCount === 0 ? "No data" : "Low volume"}
                          </Badge>
                        ) : (
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-xs font-medium tabular-nums text-foreground">
                              {w.scoredCount}/{w.sampleCount}
                            </span>
                            {coverage != null ? (
                              <div className="h-1 w-16 overflow-hidden rounded-full bg-[#1C2340]/90 dark:bg-muted">
                                <div
                                  className="h-full rounded-full bg-brand transition-all duration-500"
                                  style={{
                                    width: `${Math.min(coverage, 100)}%`,
                                  }}
                                />
                              </div>
                            ) : null}
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function QualityShell({ scores }: { scores: QualityScores }) {
  const [windowKey, setWindowKey] = useState<QualityWindowKey>("today");
  const orgWindow = scores.org[windowKey];
  const tone = scoreTone(orgWindow.score, orgWindow.insufficientData);
  const styles = SCORE_TONE_STYLES[tone];
  const coverage = coveragePercent(orgWindow);

  const trendValue =
    orgWindow.delta == null
      ? "—"
      : `${orgWindow.delta > 0 ? "+" : ""}${orgWindow.delta.toFixed(1)}`;

  return (
    <div className="flex flex-col gap-10">
      <AnalyticsSection
        id="window"
        title="Time window"
        description="Compare organization quality across rolling periods. Select a window to update all metrics below."
      >
        <WindowSelector
          value={windowKey}
          onChange={setWindowKey}
          scores={scores}
        />
      </AnalyticsSection>

      <div
        key={windowKey}
        className="flex flex-col gap-10 animate-in fade-in duration-300"
      >
        <AnalyticsSection
          id="overview"
          title="Overview"
          description={`Organization AI quality for ${QUALITY_WINDOW_LABELS[windowKey].toLowerCase()}.`}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MetricOverviewCard
              label="Quality score"
              value={scoreLabel(orgWindow)}
              icon={Gauge}
              iconClassName={styles.icon}
              valueClassName={styles.value}
              progress={
                orgWindow.score != null && !orgWindow.insufficientData
                  ? orgWindow.score
                  : undefined
              }
              progressClassName={styles.progress}
              hint={coverageHint(orgWindow)}
            />
            <MetricOverviewCard
              label="Trend vs prior period"
              value={trendValue}
              icon={orgWindow.delta != null && orgWindow.delta >= 0 ? TrendingUp : TrendingDown}
              iconClassName={
                orgWindow.delta == null
                  ? "bg-muted/60 text-muted-foreground"
                  : orgWindow.delta > 0
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : orgWindow.delta < 0
                      ? "bg-red-500/10 text-red-600 dark:text-red-400"
                      : "bg-muted/60 text-muted-foreground"
              }
              valueClassName={
                orgWindow.delta == null
                  ? "text-muted-foreground"
                  : orgWindow.delta > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : orgWindow.delta < 0
                      ? "text-red-600 dark:text-red-400"
                      : undefined
              }
              hint={trendHint(orgWindow)}
            />
            <MetricOverviewCard
              label="Scoring coverage"
              value={
                orgWindow.sampleCount === 0
                  ? "—"
                  : `${Math.round(coverage ?? 0)}%`
              }
              icon={Gauge}
              iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
              progress={coverage}
              progressClassName="bg-violet-500"
              hint={
                orgWindow.sampleCount === 0
                  ? "No requests in this window"
                  : `${orgWindow.scoredCount} scored · ${orgWindow.sampleCount} total requests`
              }
            />
          </div>
        </AnalyticsSection>

        <AnalyticsSection
          id="breakdowns"
          title="Breakdown"
          description="Drill into quality by model, provider, or feature — one dimension at a time, full width for easier scanning."
        >
          <QualityBreakdownPanel scores={scores} windowKey={windowKey} />
        </AnalyticsSection>
      </div>
    </div>
  );
}
