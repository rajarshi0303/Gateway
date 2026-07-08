"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowRightLeft,
  Box,
  Calculator,
  Info,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { LabeledFilterSelect } from "@/components/dashboard/labeled-filter-select";
import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import {
  DASHBOARD_SURFACE_CLASS,
  DASHBOARD_SURFACE_INSET_CLASS,
  DASHBOARD_SURFACE_MUTED_CLASS,
} from "@/components/dashboard/surface";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SelectGroup,
  SelectItem,
  SelectLabel,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { CatalogModel } from "../routing-policies/types";
import {
  WHATIF_RANGES,
  WHATIF_RANGE_LABELS,
  whatifFacetsResponseSchema,
  whatifResponseSchema,
  type WhatIfFacet,
  type WhatIfRange,
  type WhatIfResult,
} from "@/lib/validations/whatif";

const PROVIDER_LABELS: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};

function usd(n: number): string {
  return `$${Math.abs(n).toFixed(2)}`;
}

async function fetchFacets(range: WhatIfRange): Promise<WhatIfFacet[]> {
  const res = await fetch(`/api/whatif/facets?range=${range}`, { cache: "no-store" });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error ?? "Failed to load options.");
  const parsed = whatifFacetsResponseSchema.safeParse(body);
  return parsed.success ? parsed.data.data : [];
}

async function fetchWhatIf(params: {
  feature: string;
  currentModel: string;
  targetModel: string;
  range: WhatIfRange;
}): Promise<WhatIfResult> {
  const qs = new URLSearchParams(params).toString();
  const res = await fetch(`/api/whatif?${qs}`, { cache: "no-store" });
  const body = await res.json();
  if (!res.ok) throw new Error(body?.error ?? "Failed to run the simulation.");
  const parsed = whatifResponseSchema.safeParse(body);
  if (!parsed.success) throw new Error("Unexpected response from the simulation.");
  return parsed.data.data;
}

export function WhatIfPanel({ catalog }: { catalog: CatalogModel[] }) {
  const [range, setRange] = useState<WhatIfRange>("this_month");
  // The user's explicit picks (null = "not chosen yet"). The *effective* feature
  // and model are derived below so they always default to a valid option and stay
  // valid when the range (and thus the available facets) changes — no sync effect.
  const [pickedFeature, setPickedFeature] = useState<string | null>(null);
  const [pickedCurrentModel, setPickedCurrentModel] = useState<string | null>(null);
  const [targetModel, setTargetModel] = useState<string>("");

  const facetsQuery = useQuery({
    queryKey: ["whatif-facets", range],
    queryFn: () => fetchFacets(range),
    placeholderData: keepPreviousData,
  });

  const facets = useMemo(() => facetsQuery.data ?? [], [facetsQuery.data]);

  // Effective feature: the user's pick if it still exists in the current facets,
  // else the first available feature.
  const feature = useMemo(() => {
    if (pickedFeature && facets.some((f) => f.feature === pickedFeature)) {
      return pickedFeature;
    }
    return facets[0]?.feature ?? "";
  }, [facets, pickedFeature]);

  // Models that actually ran for the effective feature (the "slice by logged
  // model" basis). Empty until a feature with logged traffic is chosen.
  const currentModelOptions = useMemo(
    () => facets.find((f) => f.feature === feature)?.models ?? [],
    [facets, feature],
  );

  // Effective current model: the user's pick if valid for this feature, else the
  // first model that ran for it.
  const currentModel =
    pickedCurrentModel && currentModelOptions.includes(pickedCurrentModel)
      ? pickedCurrentModel
      : currentModelOptions[0] ?? "";

  // Target model catalog, grouped by provider for the picker.
  const catalogByProvider = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const m of catalog) {
      const list = groups.get(m.provider) ?? [];
      list.push(m.model);
      groups.set(m.provider, list);
    }
    return Array.from(groups.entries());
  }, [catalog]);

  const ready = Boolean(feature && currentModel && targetModel);

  const resultQuery = useQuery({
    queryKey: ["whatif", range, feature, currentModel, targetModel],
    queryFn: () => fetchWhatIf({ feature, currentModel, targetModel, range }),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  const result = resultQuery.data;
  const savings = result?.savings ?? 0;
  const isSaving = savings >= 0;
  const deltaPct =
    result && result.baseline > 0
      ? (Math.abs(savings) / result.baseline) * 100
      : undefined;
  const projectedRatio =
    result && result.baseline > 0
      ? Math.min((result.counterfactual / result.baseline) * 100, 100)
      : undefined;
  const projectedHigher =
    result != null && result.counterfactual > result.baseline;

  const featureOptions = useMemo(
    () => facets.map((f) => ({ value: f.feature, label: f.feature })),
    [facets],
  );

  const currentModelSelectOptions = useMemo(
    () =>
      currentModelOptions.map((m) => ({
        value: m,
        label: m,
        itemClassName: "font-mono text-xs",
      })),
    [currentModelOptions],
  );

  return (
    <div className="flex flex-col gap-4">
      <ScenarioBuilder
        range={range}
        onRangeChange={setRange}
        feature={feature}
        onFeatureChange={setPickedFeature}
        featureOptions={featureOptions}
        featuresDisabled={facets.length === 0}
        currentModel={currentModel}
        onCurrentModelChange={setPickedCurrentModel}
        currentModelOptions={currentModelSelectOptions}
        currentModelDisabled={currentModelOptions.length === 0}
        targetModel={targetModel}
        onTargetModelChange={setTargetModel}
        catalogByProvider={catalogByProvider}
        catalogDisabled={catalog.length === 0}
      />

      {facets.length === 0 && !facetsQuery.isPending ? (
        <EmptyState
          icon={Tag}
          title="No feature-tagged traffic yet"
          description={
            <>
              Tag requests with{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-[11px] text-foreground">
                metadata.feature
              </code>{" "}
              to simulate model swaps for this range.
            </>
          }
        />
      ) : !ready ? (
        <EmptyState
          icon={ArrowRightLeft}
          title="Choose a target model"
          description="Pick a feature and its current model, then select a target to reprice that traffic."
        />
      ) : resultQuery.isPending && !result ? (
        <ResultSkeleton />
      ) : resultQuery.isError ? (
        <EmptyState
          icon={Calculator}
          title="Couldn't run the simulation"
          description={
            (resultQuery.error as Error)?.message ??
            "Something went wrong. Try again in a moment."
          }
          tone="error"
        />
      ) : result ? (
        <SimulationResult
          result={result}
          range={range}
          isSaving={isSaving}
          savings={savings}
          deltaPct={deltaPct}
          projectedRatio={projectedRatio}
          projectedHigher={projectedHigher}
          isRefreshing={resultQuery.isFetching && !resultQuery.isPending}
        />
      ) : null}
    </div>
  );
}

function ScenarioBuilder({
  range,
  onRangeChange,
  feature,
  onFeatureChange,
  featureOptions,
  featuresDisabled,
  currentModel,
  onCurrentModelChange,
  currentModelOptions,
  currentModelDisabled,
  targetModel,
  onTargetModelChange,
  catalogByProvider,
  catalogDisabled,
}: {
  range: WhatIfRange;
  onRangeChange: (range: WhatIfRange) => void;
  feature: string;
  onFeatureChange: (feature: string) => void;
  featureOptions: { value: string; label: string }[];
  featuresDisabled: boolean;
  currentModel: string;
  onCurrentModelChange: (model: string) => void;
  currentModelOptions: {
    value: string;
    label: string;
    itemClassName?: string;
  }[];
  currentModelDisabled: boolean;
  targetModel: string;
  onTargetModelChange: (model: string) => void;
  catalogByProvider: [string, string[]][];
  catalogDisabled: boolean;
}) {
  return (
    <Card
      className={cn(
        DASHBOARD_SURFACE_CLASS,
        "axion-card gap-0 overflow-hidden py-0",
      )}
    >
      <CardContent className="px-4 py-3.5 sm:px-5">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40">
            <Calculator className="size-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                Scenario
              </p>
              <Badge
                variant="outline"
                className="border-border/60 bg-muted/40 text-[10px] font-semibold text-muted-foreground"
              >
                Live estimate
              </Badge>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              Reprice a feature&apos;s logged traffic on a different model —
              no routing changes required.
            </p>
          </div>
        </div>
      </CardContent>

      <div className="border-t border-border/60 px-4 py-3.5 sm:px-5">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Time range
          </span>
          <div
            role="group"
            aria-label="Time range"
            className={cn(
              DASHBOARD_SURFACE_INSET_CLASS,
              "inline-flex w-full gap-0.5 p-0.5 sm:w-auto",
            )}
          >
            {WHATIF_RANGES.map((r) => {
              const active = range === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => onRangeChange(r)}
                  className={cn(
                    "flex-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-all duration-200 sm:flex-none",
                    active
                      ? "bg-card text-foreground shadow-sm ring-1 ring-border/60 dark:bg-muted/60"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {WHATIF_RANGE_LABELS[r]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto_1fr] lg:items-end">
          <LabeledFilterSelect
            label="Feature"
            icon={Tag}
            value={feature}
            onValueChange={onFeatureChange}
            placeholder="Select feature"
            disabled={featuresDisabled}
            options={featureOptions}
          />

          <LabeledFilterSelect
            label="Current model"
            icon={Box}
            value={currentModel}
            onValueChange={onCurrentModelChange}
            placeholder="Select model"
            disabled={currentModelDisabled}
            options={currentModelOptions}
          />

          <div
            className="hidden items-center justify-center pb-2 lg:flex"
            aria-hidden
          >
            <div className="flex size-8 items-center justify-center rounded-full border border-border/60 bg-muted/40 text-muted-foreground transition-colors duration-200">
              <ArrowRight className="size-3.5" />
            </div>
          </div>

          <LabeledFilterSelect
            label="Switch to"
            icon={ArrowRightLeft}
            value={targetModel}
            onValueChange={onTargetModelChange}
            placeholder="Select target"
            disabled={catalogDisabled}
            groupedDropdown
          >
            {catalogByProvider.map(([provider, models]) => (
              <SelectGroup key={provider}>
                <SelectLabel>
                  {PROVIDER_LABELS[provider] ?? provider}
                </SelectLabel>
                {models.map((m) => (
                  <SelectItem key={m} value={m} className="font-mono text-xs">
                    {m}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </LabeledFilterSelect>
        </div>
      </div>
    </Card>
  );
}

function SimulationResult({
  result,
  range,
  isSaving,
  savings,
  deltaPct,
  projectedRatio,
  projectedHigher,
  isRefreshing,
}: {
  result: WhatIfResult;
  range: WhatIfRange;
  isSaving: boolean;
  savings: number;
  deltaPct: number | undefined;
  projectedRatio: number | undefined;
  projectedHigher: boolean;
  isRefreshing: boolean;
}) {
  const nearZero = Math.abs(savings) < 0.005;

  return (
    <Card
      className={cn(
        DASHBOARD_SURFACE_CLASS,
        "axion-card gap-0 overflow-hidden py-0 transition-opacity duration-200",
        isRefreshing && "opacity-70",
      )}
    >
      <CardContent className="px-4 py-3.5 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-medium text-muted-foreground">
              Simulation result
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <ModelChip>{result.currentModel}</ModelChip>
              <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
              <ModelChip accent>{result.targetModel}</ModelChip>
              <span className="text-[11px] text-muted-foreground">
                for{" "}
                <span className="font-medium text-foreground">
                  {result.feature}
                </span>
              </span>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            <Badge
              variant="outline"
              className="border-border/60 bg-muted/40 text-[10px] font-semibold text-muted-foreground"
            >
              {WHATIF_RANGE_LABELS[range]}
            </Badge>
            <Badge
              variant="outline"
              className="border-border/60 bg-muted/40 text-[10px] font-semibold tabular-nums text-muted-foreground"
            >
              {result.requestCount.toLocaleString()} request
              {result.requestCount === 1 ? "" : "s"}
            </Badge>
          </div>
        </div>
      </CardContent>

      <div className="border-t border-border/60 px-4 py-4 sm:px-5">
        <div
          className={cn(
            "relative overflow-hidden rounded-xl border px-4 py-4 transition-colors duration-300 sm:px-5 sm:py-5",
            nearZero
              ? "border-border/50 bg-muted/15"
              : isSaving
                ? "border-emerald-500/25 bg-emerald-500/5 dark:bg-emerald-500/8"
                : "border-amber-500/25 bg-amber-500/5 dark:bg-amber-500/8",
          )}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-200",
                    nearZero
                      ? "bg-muted/60 text-muted-foreground"
                      : isSaving
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
                  )}
                >
                  {isSaving || nearZero ? (
                    <TrendingDown className="size-4" />
                  ) : (
                    <TrendingUp className="size-4" />
                  )}
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {nearZero
                    ? "Estimated difference"
                    : isSaving
                      ? "Estimated savings"
                      : "Estimated extra cost"}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-baseline gap-2.5">
                <span
                  className={cn(
                    "text-[2rem] font-semibold tabular-nums leading-none tracking-tight transition-colors duration-300",
                    nearZero
                      ? "text-foreground"
                      : isSaving
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-500",
                  )}
                >
                  {nearZero ? "$0.00" : usd(savings)}
                </span>
                {deltaPct != null && !nearZero ? (
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums",
                      isSaving
                        ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                        : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {isSaving ? "−" : "+"}
                    {deltaPct.toFixed(1)}%
                  </span>
                ) : null}
              </div>

              <p className="mt-2 text-xs leading-snug text-muted-foreground">
                {nearZero
                  ? "Target rates match this slice closely"
                  : isSaving
                    ? "Lower spend if this traffic ran on the target model"
                    : "Higher spend if this traffic ran on the target model"}
              </p>
            </div>

            {deltaPct != null && !nearZero ? (
              <div className="w-full sm:max-w-44">
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>vs baseline</span>
                  <span className="font-semibold tabular-nums text-foreground">
                    {deltaPct.toFixed(0)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/70">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500 ease-out",
                      isSaving ? "bg-emerald-500" : "bg-amber-500",
                    )}
                    style={{
                      width: `${Math.min(Math.max(deltaPct, 0), 100)}%`,
                    }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <MetricOverviewCard
            label="Actual (baseline)"
            value={usd(result.baseline)}
            icon={Calculator}
            iconClassName="bg-brand-subtle text-brand-strong ring-1 ring-brand-border/40"
            hint="What you actually paid for this slice"
          />
          <MetricOverviewCard
            label="Projected on target"
            value={usd(result.counterfactual)}
            icon={ArrowRightLeft}
            iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
            valueClassName={
              projectedHigher ? "text-amber-600 dark:text-amber-500" : undefined
            }
            progress={projectedRatio}
            progressClassName={
              projectedHigher ? "bg-amber-500" : "bg-violet-500"
            }
            hint="Re-priced at the target model's rates"
          />
        </div>
      </div>

      <div className="border-t border-border/60 px-4 py-3 sm:px-5">
        <div className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3.5 shrink-0 opacity-70" />
          <p>
            Estimate reuses recorded token counts. Tokenizers, output length,
            caching, and reasoning tokens differ across models — treat this as
            directional. For reasoning models (o-series / GPT-5) the target cost
            is slightly overstated, so real savings are likely a little higher.
          </p>
        </div>
      </div>
    </Card>
  );
}

function ModelChip({
  children,
  accent = false,
}: {
  children: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full truncate rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-medium",
        accent
          ? "border-brand-border/50 bg-brand-subtle/60 text-brand-strong"
          : "border-border/60 bg-muted/40 text-foreground",
      )}
    >
      {children}
    </span>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
  tone = "default",
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: React.ReactNode;
  tone?: "default" | "error";
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center px-5 py-10 text-center",
        tone === "error"
          ? "rounded-xl border border-red-300/60 bg-red-50/60 dark:border-red-900/40 dark:bg-red-950/20"
          : DASHBOARD_SURFACE_MUTED_CLASS,
      )}
    >
      <div
        className={cn(
          "mb-3 flex size-10 items-center justify-center rounded-lg border",
          tone === "error"
            ? "border-red-300/50 bg-red-500/10 text-red-600 dark:border-red-900/40 dark:text-red-400"
            : "border-border/60 bg-muted/40 text-muted-foreground",
        )}
      >
        <Icon className="size-4" />
      </div>
      <p
        className={cn(
          "text-sm font-medium",
          tone === "error"
            ? "text-red-700 dark:text-red-300"
            : "text-foreground",
        )}
      >
        {title}
      </p>
      <p
        className={cn(
          "mx-auto mt-1.5 max-w-md text-xs leading-relaxed",
          tone === "error"
            ? "text-red-600/90 dark:text-red-300/90"
            : "text-muted-foreground",
        )}
      >
        {description}
      </p>
    </div>
  );
}

function ResultSkeleton() {
  return (
    <Card
      className={cn(
        DASHBOARD_SURFACE_CLASS,
        "gap-0 overflow-hidden py-0 shadow-sm",
      )}
    >
      <CardContent className="px-4 py-3.5 sm:px-5">
        <Skeleton className="h-4 w-28" />
        <div className="mt-2.5 flex gap-2">
          <Skeleton className="h-6 w-28 rounded-md" />
          <Skeleton className="h-6 w-32 rounded-md" />
        </div>
      </CardContent>
      <div className="border-t border-border/60 px-4 py-4 sm:px-5">
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
      </div>
      <div className="border-t border-border/60 px-4 py-3 sm:px-5">
        <Skeleton className="h-8 w-full" />
      </div>
    </Card>
  );
}
