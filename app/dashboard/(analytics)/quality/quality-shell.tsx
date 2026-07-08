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
import { ProviderLogo } from "@/components/provider-logo";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  GovernanceStatusPill,
} from "../../cost-governance/governance-table-primitives";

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

function formatComputedAt(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function TrendBadge({ window }: { window: QualityWindow }) {
  if (window.delta == null) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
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
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums",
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
                "font-semibold tabular-nums",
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

function QualityWindowCard({
  value,
  onChange,
  scores,
}: {
  value: QualityWindowKey;
  onChange: (key: QualityWindowKey) => void;
  scores: QualityScores;
}) {
  return (
    <Card className="axion-card dashboard-surface gap-0 overflow-hidden border-border/50 py-0">
      <CardContent className="px-4 py-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-start gap-2">
            <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40">
              <Gauge className="size-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                Time window
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                Select a period — all metrics below update together
              </p>
              {scores.computedAt ? (
                <p className="mt-1 text-[10px] text-muted-foreground/80">
                  Last computed {formatComputedAt(scores.computedAt)}
                </p>
              ) : null}
            </div>
          </div>
          <WindowSelector value={value} onChange={onChange} scores={scores} />
        </div>
      </CardContent>
    </Card>
  );
}

type QualityDimension = "model" | "provider" | "feature";

const QUALITY_DIMENSION_ORDER: QualityDimension[] = [
  "provider",
  "model",
  "feature",
];

const DIMENSION_CONFIG: Record<
  QualityDimension,
  {
    label: string;
    description: string;
    icon: typeof Boxes;
  }
> = {
  provider: {
    label: "Provider",
    description: "Quality comparison across upstream providers",
    icon: Building2,
  },
  model: {
    label: "Model",
    description: "Which models produce the highest-quality responses",
    icon: Boxes,
  },
  feature: {
    label: "Feature",
    description: "Scores grouped by feature metadata tag",
    icon: Tag,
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
      {QUALITY_DIMENSION_ORDER.map((key) => {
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

function BreakdownNameCell({
  name,
  dimension,
}: {
  name: string;
  dimension: QualityDimension;
}) {
  if (dimension === "provider") {
    return (
      <div className="flex min-w-0 items-center gap-2">
        <ProviderLogo provider={name} size={22} />
        <span className="truncate text-xs font-medium capitalize text-foreground">
          {name}
        </span>
      </div>
    );
  }

  if (dimension === "model") {
    const provider = inferProviderFromModel(name);
    return (
      <div className="flex min-w-0 items-center gap-2">
        {provider ? (
          <ProviderLogo provider={provider} size={22} />
        ) : (
          <div className="flex size-[22px] shrink-0 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
            <Boxes className="size-3" />
          </div>
        )}
        <span
          className="truncate font-mono text-[11px] font-medium text-foreground"
          title={name}
        >
          {name}
        </span>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="flex size-[22px] shrink-0 items-center justify-center rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400">
        <Tag className="size-3" />
      </div>
      <span className="truncate text-xs font-medium text-foreground" title={name}>
        {name}
      </span>
    </div>
  );
}

function QualityMetricColumn({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-0.5 sm:items-end", className)}>
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/70">
        {label}
      </span>
      {children}
    </div>
  );
}

const BREAKDOWN_ROW_GRID =
  "grid grid-cols-12 items-start gap-x-4 gap-y-3";

function QualityBreakdownRow({
  row,
  windowKey,
  dimension,
}: {
  row: QualityDimensionRow;
  windowKey: QualityWindowKey;
  dimension: QualityDimension;
}) {
  const w = row[windowKey];
  const tone = scoreTone(w.score, w.insufficientData);
  const styles = SCORE_TONE_STYLES[tone];
  const coverage = coveragePercent(w);

  return (
    <div className="rounded-lg border border-border/40 bg-background/70 px-3 py-2.5 transition-colors hover:border-border/60 hover:bg-muted/15">
      <div className={BREAKDOWN_ROW_GRID}>
        <div className="col-span-12 sm:col-span-5 lg:col-span-6">
          <BreakdownNameCell name={row.dimensionValue} dimension={dimension} />
        </div>

        <div className="col-span-4 sm:col-span-2">
          <QualityMetricColumn label="Score">
            <span
              className={cn(
                "text-sm font-semibold tabular-nums leading-none sm:text-right",
                styles.value,
              )}
            >
              {scoreLabel(w)}
            </span>
          </QualityMetricColumn>
        </div>

        <div className="col-span-4 sm:col-span-2">
          <QualityMetricColumn label="Trend">
            <div className="sm:flex sm:justify-end">
              <TrendBadge window={w} />
            </div>
          </QualityMetricColumn>
        </div>

        <div className="col-span-4 sm:col-span-3 lg:col-span-2">
          <QualityMetricColumn label="Coverage">
            {w.insufficientData ? (
              <div className="sm:flex sm:justify-end">
                <GovernanceStatusPill
                  label={w.sampleCount === 0 ? "No data" : "Low volume"}
                  tone={w.sampleCount === 0 ? "neutral" : "warning"}
                />
              </div>
            ) : (
              <>
                <span className="text-[11px] font-medium tabular-nums leading-none text-foreground sm:text-right">
                  {w.scoredCount}/{w.sampleCount}
                </span>
                {coverage != null ? (
                  <span className="text-[10px] tabular-nums text-muted-foreground sm:text-right">
                    {Math.round(coverage)}% scored
                  </span>
                ) : null}
              </>
            )}
          </QualityMetricColumn>
        </div>
      </div>

      {w.score != null && !w.insufficientData ? (
        <div className="relative mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted/35">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              styles.progress,
            )}
            style={{ width: `${Math.min(Math.max(w.score, 0), 100)}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

function BreakdownColumnHeaders() {
  return (
    <div
      className={cn(
        "mb-2 hidden px-3 sm:grid",
        BREAKDOWN_ROW_GRID,
        "text-[10px] font-medium uppercase tracking-wider text-muted-foreground/80",
      )}
    >
      <span className="col-span-12 sm:col-span-5 lg:col-span-6">Name</span>
      <span className="col-span-4 text-right sm:col-span-2">Score</span>
      <span className="col-span-4 text-right sm:col-span-2">Trend</span>
      <span className="col-span-4 text-right sm:col-span-3 lg:col-span-2">
        Coverage
      </span>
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
  const [dimension, setDimension] = useState<QualityDimension>("provider");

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
      (a, b) => (b[windowKey].score ?? -1) - (a[windowKey].score ?? -1),
    );

  const scoredRows = sorted.filter(
    (row) =>
      !row[windowKey].insufficientData && row[windowKey].score != null,
  );
  const topScore = scoredRows[0]?.[windowKey].score ?? null;

  return (
    <Card className="axion-card dashboard-surface gap-0 overflow-hidden border-border/50 py-0">
      <div className="border-b border-border/50 px-4 py-4 sm:px-5">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/50 bg-muted/30 text-muted-foreground">
                <Icon className="size-3.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold tracking-tight text-foreground">
                  By {config.label.toLowerCase()}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                  {config.description}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-baseline gap-3 sm:flex-col sm:items-end sm:gap-1">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Top score
              </span>
              <span className="text-xl font-bold tabular-nums leading-none tracking-tight text-foreground">
                {topScore != null ? topScore.toFixed(1) : "—"}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {sorted.length} {sorted.length === 1 ? "entry" : "entries"}
              </span>
            </div>
          </div>

          <DimensionSelector
            value={dimension}
            onChange={setDimension}
            counts={counts}
          />
        </div>
      </div>

      <div key={dimension} className="animate-in fade-in px-4 py-4 duration-200 sm:px-5">
        {sorted.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <div className="flex size-7 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
                <Icon className="size-3.5" />
              </div>
              <div className="max-w-sm">
                <p className="text-sm font-medium text-foreground">No data yet</p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {config.label} scores appear here once enough requests are
                  sampled in this window.
                </p>
              </div>
            </div>
          ) : (
            <>
              <BreakdownColumnHeaders />
              <div className="flex flex-col gap-2">
                {sorted.map((row) => (
                  <QualityBreakdownRow
                    key={row.dimensionValue}
                    row={row}
                    windowKey={windowKey}
                    dimension={dimension}
                  />
                ))}
              </div>
            </>
          )}
      </div>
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
      <QualityWindowCard
        value={windowKey}
        onChange={setWindowKey}
        scores={scores}
      />

      <div
        key={windowKey}
        className="flex animate-in flex-col gap-10 duration-300 fade-in"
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
              icon={
                orgWindow.delta != null && orgWindow.delta >= 0
                  ? TrendingUp
                  : TrendingDown
              }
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
          description="Drill into quality by model, provider, or feature."
        >
          <QualityBreakdownPanel scores={scores} windowKey={windowKey} />
        </AnalyticsSection>
      </div>
    </div>
  );
}
