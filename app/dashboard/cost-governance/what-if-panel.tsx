"use client";

import { useMemo, useState, type ComponentType } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowRightLeft,
  Box,
  Calculator,
  CalendarRange,
  Info,
  Sparkles,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { LabeledFilterSelect } from "@/components/dashboard/labeled-filter-select";
import {
  DASHBOARD_SURFACE_INSET_CLASS,
} from "@/components/dashboard/surface";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

function ContextPill({
  icon: Icon,
  label,
  active,
  mono,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  mono?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium sm:gap-1.5 sm:rounded-full sm:px-2.5 sm:py-1 sm:text-[11px]",
        active
          ? "border-brand-border/80 bg-brand-subtle/80 text-brand-strong"
          : "border-border/60 bg-background/80 text-muted-foreground",
        mono && "font-mono",
      )}
    >
      <Icon className="size-2.5 shrink-0 opacity-70 sm:size-3" />
      <span className="truncate">{label}</span>
    </span>
  );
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
  const isSimulating = resultQuery.isFetching && ready;
  const deltaPct =
    result && result.baseline > 0
      ? (Math.abs(savings) / result.baseline) * 100
      : undefined;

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
    <div className="playground-canvas flex flex-col gap-0">
      <Card className="overflow-hidden border-border/60 bg-background/95 shadow-md shadow-black/3 backdrop-blur-sm dark:shadow-black/20">
        {/* ── Playground-style header ── */}
        <CardHeader className="flex-none space-y-0 border-b border-border/60 bg-linear-to-r from-brand-subtle/40 via-brand-subtle/10 to-transparent px-3 py-2.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <CardTitle className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground">
              <div className="flex size-6 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle shadow-sm">
                <Sparkles className="size-3 text-brand-strong" />
              </div>
              <span>What-if lab</span>
            </CardTitle>

            <div className="hidden h-4 w-px shrink-0 bg-border/60 sm:block" />

            <div
              className={cn(
                "flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto sm:gap-2",
                "scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
              )}
            >
              <ContextPill
                icon={CalendarRange}
                label={WHATIF_RANGE_LABELS[range]}
                active
              />
              {feature ? (
                <ContextPill icon={Tag} label={feature} />
              ) : null}
              {currentModel ? (
                <ContextPill icon={Box} label={currentModel} mono />
              ) : null}
              {targetModel ? (
                <ContextPill
                  icon={ArrowRightLeft}
                  label={targetModel}
                  mono
                  active
                />
              ) : null}

              {isSimulating ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:text-[11px] dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                  </span>
                  Simulating
                </span>
              ) : result ? (
                <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-brand-strong sm:text-[11px]">
                  Results ready
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground/80 sm:text-[11px]">
                  Ready
                </span>
              )}
            </div>
          </div>
        </CardHeader>

        {/* ── Scenario composer ── */}
        <div className="border-b border-border/60 bg-muted/10 px-4 py-4 sm:px-5">
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-tight text-foreground">
                Scenario
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                Reprice a feature&apos;s logged traffic on a different model —
                no routing changes required.
              </p>
            </div>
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
                    onClick={() => setRange(r)}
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

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:items-end">
            <LabeledFilterSelect
              label="Feature"
              icon={Tag}
              value={feature}
              onValueChange={setPickedFeature}
              placeholder="Select feature"
              disabled={facets.length === 0}
              options={featureOptions}
            />

            <LabeledFilterSelect
              label="Current model"
              icon={Box}
              value={currentModel}
              onValueChange={setPickedCurrentModel}
              placeholder="Select model"
              disabled={currentModelOptions.length === 0}
              options={currentModelSelectOptions}
            />

            <LabeledFilterSelect
              label="Switch to"
              icon={ArrowRightLeft}
              value={targetModel}
              onValueChange={setTargetModel}
              placeholder="Select target"
              disabled={catalog.length === 0}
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

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
            <span className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-1">
              ① Pick feature
            </span>
            <span className="text-muted-foreground/40">→</span>
            <span className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-1">
              ② Choose models
            </span>
            <span className="text-muted-foreground/40">→</span>
            <span className="rounded-full border border-border/60 bg-muted/30 px-2.5 py-1">
              ③ Compare cost
            </span>
          </div>
        </div>

        {/* ── Results stage ── */}
        <CardContent className="p-4 sm:p-5">
          <div className="relative min-h-[320px] overflow-hidden rounded-xl border border-border/50 bg-linear-to-b from-muted/25 via-muted/10 to-background shadow-inner">
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-linear-to-b from-muted/30 to-transparent" />

            <div className="relative p-4 sm:p-5">
              {facets.length === 0 && !facetsQuery.isPending ? (
                <EmptyStage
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
                <EmptyStage
                  icon={ArrowRightLeft}
                  title="Compare models on real traffic"
                  description="Pick a feature and its current model, then select a target to reprice that slice — like running a compare, but for cost."
                  steps
                />
              ) : resultQuery.isPending && !result ? (
                <ResultSkeleton />
              ) : resultQuery.isError ? (
                <EmptyStage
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
                  isRefreshing={isSimulating && !resultQuery.isPending}
                />
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SimulationResult({
  result,
  range,
  isSaving,
  savings,
  deltaPct,
  isRefreshing,
}: {
  result: WhatIfResult;
  range: WhatIfRange;
  isSaving: boolean;
  savings: number;
  deltaPct: number | undefined;
  isRefreshing: boolean;
}) {
  const nearZero = Math.abs(savings) < 0.005;

  return (
    <div
      className={cn(
        "flex flex-col gap-4 transition-opacity duration-200",
        isRefreshing && "opacity-70",
      )}
    >
      {/* Summary strip — mirrors CompareSummaryBar */}
      <div
        className={cn(
          "flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-2.5 text-xs shadow-sm",
          nearZero
            ? "border-border/50 bg-linear-to-r from-muted/40 via-background to-background"
            : isSaving
              ? "border-emerald-500/25 bg-linear-to-r from-emerald-500/10 via-background to-background"
              : "border-amber-500/25 bg-linear-to-r from-amber-500/10 via-background to-background",
        )}
      >
        <span className="font-semibold uppercase tracking-wide text-muted-foreground">
          Summary
        </span>

        <span className="inline-flex items-center gap-1.5 text-foreground">
          {nearZero ? (
            <Calculator className="size-3.5 text-muted-foreground" />
          ) : isSaving ? (
            <TrendingDown className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <TrendingUp className="size-3.5 text-amber-600 dark:text-amber-400" />
          )}
          <span className="text-muted-foreground">
            {nearZero
              ? "Difference:"
              : isSaving
                ? "Est. savings:"
                : "Est. extra:"}
          </span>
          <span
            className={cn(
              "font-semibold tabular-nums",
              nearZero
                ? "text-foreground"
                : isSaving
                  ? "text-emerald-700 dark:text-emerald-400"
                  : "text-amber-700 dark:text-amber-400",
            )}
          >
            {nearZero ? "$0.00" : usd(savings)}
          </span>
          {deltaPct != null && !nearZero ? (
            <span
              className={cn(
                "rounded-full border px-1.5 py-px text-[10px] font-semibold tabular-nums",
                isSaving
                  ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
              )}
            >
              {isSaving ? "−" : "+"}
              {deltaPct.toFixed(1)}%
            </span>
          ) : null}
        </span>

        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <Tag className="size-3.5" />
          <span className="font-medium text-foreground">{result.feature}</span>
        </span>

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

      {/* Side-by-side compare columns */}
      <div className="grid gap-3 lg:grid-cols-2">
        <CompareColumn
          label="Actual"
          subtitle="Baseline spend"
          model={result.currentModel}
          value={usd(result.baseline)}
          hint="What you actually paid for this slice"
          tone="baseline"
        />
        <CompareColumn
          label="Projected"
          subtitle="On target model"
          model={result.targetModel}
          value={usd(result.counterfactual)}
          hint="Re-priced at the target model's rates"
          tone={
            nearZero ? "neutral" : isSaving ? "saving" : "costlier"
          }
          badge={
            nearZero
              ? "Similar"
              : isSaving
                ? "Cheaper"
                : "Costlier"
          }
        />
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-border/50 bg-background/80 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-3.5 shrink-0 opacity-70" />
        <p>
          Estimate reuses recorded token counts. Tokenizers, output length,
          caching, and reasoning tokens differ across models — treat this as
          directional. For reasoning models (o-series / GPT-5) the target cost
          is slightly overstated, so real savings are likely a little higher.
        </p>
      </div>
    </div>
  );
}

function CompareColumn({
  label,
  subtitle,
  model,
  value,
  hint,
  tone,
  badge,
}: {
  label: string;
  subtitle: string;
  model: string;
  value: string;
  hint: string;
  tone: "baseline" | "saving" | "costlier" | "neutral";
  badge?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl border bg-background/95 shadow-sm transition-colors duration-200",
        tone === "baseline" && "border-border/60",
        tone === "neutral" && "border-border/60",
        tone === "saving" && "border-emerald-500/25",
        tone === "costlier" && "border-amber-500/25",
      )}
    >
      <div
        className={cn(
          "flex flex-col gap-2 border-b px-3.5 py-2.5",
          tone === "baseline" && "border-border/60 bg-muted/15",
          tone === "neutral" && "border-border/60 bg-muted/15",
          tone === "saving" &&
            "border-emerald-500/20 bg-emerald-500/5 dark:bg-emerald-500/8",
          tone === "costlier" &&
            "border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/8",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-foreground">
                {label}
              </span>
              {badge ? (
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-semibold",
                    tone === "saving" &&
                      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                    tone === "costlier" &&
                      "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400",
                    (tone === "baseline" || tone === "neutral") &&
                      "border-border/60 bg-muted/40 text-muted-foreground",
                  )}
                >
                  {badge}
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-border/60 bg-background text-[10px] text-muted-foreground"
                >
                  Logged
                </Badge>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {subtitle}
            </p>
          </div>
        </div>
        <span className="inline-flex max-w-full truncate rounded-md border border-border/60 bg-background/80 px-1.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
          {model}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-2 px-3.5 py-4">
        <span
          className={cn(
            "text-[1.75rem] font-semibold tabular-nums leading-none tracking-tight",
            tone === "saving" && "text-emerald-600 dark:text-emerald-400",
            tone === "costlier" && "text-amber-600 dark:text-amber-500",
            (tone === "baseline" || tone === "neutral") && "text-foreground",
          )}
        >
          {value}
        </span>
        <p className="text-xs leading-snug text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function EmptyStage({
  icon: Icon,
  title,
  description,
  tone = "default",
  steps = false,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: React.ReactNode;
  tone?: "default" | "error";
  steps?: boolean;
}) {
  if (tone === "error") {
    return (
      <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-xl border border-red-300/60 bg-red-50/60 px-5 py-10 text-center dark:border-red-900/40 dark:bg-red-950/20">
        <div className="flex size-10 items-center justify-center rounded-lg border border-red-300/50 bg-red-500/10 text-red-600 dark:border-red-900/40 dark:text-red-400">
          <Icon className="size-4" />
        </div>
        <p className="text-sm font-medium text-red-700 dark:text-red-300">
          {title}
        </p>
        <p className="mx-auto max-w-md text-xs leading-relaxed text-red-600/90 dark:text-red-300/90">
          {description}
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center gap-6 px-4 py-10 text-center">
      <div className="relative">
        <div className="absolute -inset-6 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative flex size-16 items-center justify-center rounded-3xl border border-brand-border/80 bg-linear-to-br from-brand-subtle via-brand-subtle/60 to-background shadow-lg shadow-brand-border/30 sm:size-20">
          <Icon className="size-7 text-brand-strong sm:size-9" />
          <div className="absolute inset-0 rounded-3xl bg-linear-to-br from-white/50 to-transparent dark:from-white/5" />
        </div>
      </div>

      <div className="flex max-w-md flex-col gap-2">
        <p className="text-lg font-semibold tracking-tight text-foreground">
          {title}
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      {steps ? (
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
          <span className="rounded-full border border-border/60 bg-muted/30 px-3 py-1">
            ① Select feature
          </span>
          <span className="text-muted-foreground/40">→</span>
          <span className="rounded-full border border-border/60 bg-muted/30 px-3 py-1">
            ② Pick target model
          </span>
          <span className="text-muted-foreground/40">→</span>
          <span className="rounded-full border border-border/60 bg-muted/30 px-3 py-1">
            ③ See projected cost
          </span>
        </div>
      ) : null}
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-11 w-full rounded-xl" />
      <div className="grid gap-3 lg:grid-cols-2">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
      <Skeleton className="h-14 w-full rounded-lg" />
    </div>
  );
}
