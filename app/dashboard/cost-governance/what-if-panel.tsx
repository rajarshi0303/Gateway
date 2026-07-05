"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowRightLeft,
  Box,
  Calculator,
  Calendar,
  Tag,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

import { LabeledFilterSelect } from "@/components/dashboard/labeled-filter-select";
import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SelectGroup,
  SelectItem,
  SelectLabel,
} from "@/components/ui/select";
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

  const timeRangeOptions = useMemo(
    () =>
      WHATIF_RANGES.map((r) => ({
        value: r,
        label: WHATIF_RANGE_LABELS[r],
      })),
    [],
  );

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
    <div className="flex flex-col gap-5">
      <div className="rounded-lg border border-border/60 bg-muted/10 p-4 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledFilterSelect
            label="Time range"
            icon={Calendar}
            value={range}
            onValueChange={(v) => setRange(v as WhatIfRange)}
            options={timeRangeOptions}
          />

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
                <SelectLabel>{PROVIDER_LABELS[provider] ?? provider}</SelectLabel>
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

      {/* Result */}
      {facets.length === 0 && !facetsQuery.isPending ? (
        <EmptyNote>
          No feature-tagged traffic in this range yet. Tag requests with{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
            metadata.feature
          </code>{" "}
          to simulate model swaps here.
        </EmptyNote>
      ) : !ready ? (
        <EmptyNote>Pick a feature, its current model, and a target model to run the simulation.</EmptyNote>
      ) : resultQuery.isPending ? (
        <ResultSkeleton />
      ) : resultQuery.isError ? (
        <EmptyNote tone="error">
          {(resultQuery.error as Error)?.message ?? "Couldn't run the simulation."}
        </EmptyNote>
      ) : result ? (
        <div className="flex flex-col gap-4">
          <p className="text-xs text-muted-foreground">
            If <span className="font-mono text-foreground">{result.currentModel}</span>{" "}
            traffic for <span className="font-medium text-foreground">{result.feature}</span>{" "}
            <ArrowRight className="inline size-3 -translate-y-px" />{" "}
            <span className="font-mono text-foreground">{result.targetModel}</span>
            {" — "}
            {WHATIF_RANGE_LABELS[range].toLowerCase()}, across {result.requestCount.toLocaleString()}{" "}
            request{result.requestCount === 1 ? "" : "s"}.
          </p>

          <div className="grid gap-4 sm:grid-cols-3">
            <MetricOverviewCard
              label={isSaving ? "Estimated savings" : "Estimated extra cost"}
              value={usd(savings)}
              icon={isSaving ? TrendingDown : TrendingUp}
              iconClassName={
                isSaving
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }
              valueClassName={
                isSaving
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-500"
              }
              progress={deltaPct}
              progressClassName={isSaving ? "bg-emerald-500" : "bg-amber-500"}
              hint={
                isSaving
                  ? "Lower spend on the target model"
                  : "Target model costs more here"
              }
            />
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
              icon={Calculator}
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

          <p className="rounded-lg border border-border/50 bg-muted/10 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
            Estimate reuses the recorded token counts. Tokenizers, output length,
            caching and reasoning tokens differ across models, so treat this as
            directional. For reasoning models (o-series / GPT-5) the target cost is
            slightly overstated, so real savings are likely a little higher.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function EmptyNote({
  children,
  tone = "default",
}: {
  children: React.ReactNode;
  tone?: "default" | "error";
}) {
  return (
    <div
      className={
        tone === "error"
          ? "rounded-lg border border-red-300/60 bg-red-50/60 px-4 py-8 text-center text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
          : "rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-8 text-center text-sm text-muted-foreground"
      }
    >
      {children}
    </div>
  );
}

function ResultSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-4 w-2/3" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
