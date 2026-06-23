"use client";

import type { LucideIcon } from "lucide-react";
import {
  Box,
  Calendar,
  Globe,
  Loader2,
  Server,
  SlidersHorizontal,
  Tag,
  X,
} from "lucide-react";

import { ProviderLogo } from "@/components/provider-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const RANGE_OPTIONS = [
  { value: "24h", label: "Last 24 hours" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
] as const;

export type AnalyticsRangeKey = (typeof RANGE_OPTIONS)[number]["value"];

export type AnalyticsFilters = {
  provider?: string;
  model?: string;
  env?: string;
  feature?: string;
};

export type AnalyticsFacets = {
  providers: string[];
  models: string[];
  envs: string[];
  features: string[];
};

const ALL = "__all__";

const TOOLBAR_SELECT_TRIGGER_CLASS =
  "h-8 w-[10.5rem] gap-2 bg-background focus:border-input focus:ring-0 focus-visible:border-input focus-visible:ring-0";

const FILTER_CONFIG = [
  {
    key: "provider",
    label: "Provider",
    facet: "providers",
    icon: Server,
    allLabel: "All providers",
  },
  {
    key: "model",
    label: "Model",
    facet: "models",
    icon: Box,
    allLabel: "All models",
  },
  {
    key: "env",
    label: "Environment",
    facet: "envs",
    icon: Globe,
    allLabel: "All environments",
  },
  {
    key: "feature",
    label: "Feature",
    facet: "features",
    icon: Tag,
    allLabel: "All features",
  },
] as const satisfies ReadonlyArray<{
  key: keyof AnalyticsFilters;
  label: string;
  facet: keyof AnalyticsFacets;
  icon: LucideIcon;
  allLabel: string;
}>;

function FilterSelect({
  label,
  allLabel,
  icon: Icon,
  value,
  options,
  onChange,
}: {
  label: string;
  allLabel: string;
  icon: LucideIcon;
  value: string | undefined;
  options: string[];
  onChange: (value: string | undefined) => void;
}) {
  const items =
    value && !options.includes(value) ? [value, ...options] : options;
  const isActive = Boolean(value);

  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? undefined : next)}
    >
      <SelectTrigger
        size="sm"
        aria-label={label}
        className={cn(
          TOOLBAR_SELECT_TRIGGER_CLASS,
          isActive &&
            "border-brand-border/70 bg-brand-subtle/40 text-foreground",
        )}
      >
        <Icon className="size-3.5 shrink-0 text-muted-foreground" />
        <SelectValue placeholder={allLabel} />
      </SelectTrigger>
      <SelectContent position="popper" align="start" className="min-w-[12rem]">
        <SelectGroup>
          <SelectLabel>{label}</SelectLabel>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {items.map((option) => (
            <SelectItem key={option} value={option}>
              {label === "Provider" ? (
                <span className="flex items-center gap-2">
                  <ProviderLogo provider={option} size={16} />
                  <span className="truncate">{option}</span>
                </span>
              ) : (
                option
              )}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

function FilterSkeleton() {
  return (
    <>
      <div className="h-8 w-[10.5rem] animate-pulse rounded-lg bg-muted" />
      <div className="h-8 w-[10.5rem] animate-pulse rounded-lg bg-muted" />
      <div className="h-8 w-[10.5rem] animate-pulse rounded-lg bg-muted" />
      <div className="h-8 w-[10.5rem] animate-pulse rounded-lg bg-muted" />
    </>
  );
}

type AnalyticsFilterToolbarProps = {
  facets?: AnalyticsFacets;
  filters: AnalyticsFilters;
  onFiltersChange: (filters: AnalyticsFilters) => void;
  range: AnalyticsRangeKey;
  onRangeChange: (range: AnalyticsRangeKey) => void;
  isFetching?: boolean;
  isPending?: boolean;
};

export function AnalyticsFilterToolbar({
  facets,
  filters,
  onFiltersChange,
  range,
  onRangeChange,
  isFetching = false,
  isPending = false,
}: AnalyticsFilterToolbarProps) {
  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="relative z-30 shrink-0 border-b border-border/50 bg-background px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-1 flex items-center gap-2 pr-1">
          <SlidersHorizontal className="size-3.5 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">
            Filters
          </span>
          {activeFilterCount > 0 ? (
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
              {activeFilterCount}
            </Badge>
          ) : null}
        </div>

        <Separator orientation="vertical" className="hidden h-5 sm:block" />

        {facets
          ? FILTER_CONFIG.map(({ key, label, facet, icon, allLabel }) => {
              const options = facets[facet];
              if (options.length === 0) return null;
              return (
                <FilterSelect
                  key={key}
                  label={label}
                  allLabel={allLabel}
                  icon={icon}
                  value={filters[key]}
                  options={options}
                  onChange={(value) =>
                    onFiltersChange({ ...filters, [key]: value })
                  }
                />
              );
            })
          : isPending
            ? <FilterSkeleton />
            : null}

        {activeFilterCount > 0 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onFiltersChange({})}
            className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            aria-label="Clear all filters"
          >
            <X className="size-3.5" />
            Clear
          </Button>
        ) : null}

        <div className="ml-auto flex items-center gap-2">
          {isFetching && !isPending ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Updating
            </span>
          ) : null}

          <Select
            value={range}
            onValueChange={(next) => onRangeChange(next as AnalyticsRangeKey)}
          >
            <SelectTrigger
              size="sm"
              aria-label="Date range"
              className={TOOLBAR_SELECT_TRIGGER_CLASS}
            >
              <Calendar className="size-3.5 shrink-0 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="end" className="min-w-[12rem]">
              <SelectGroup>
                <SelectLabel>Date range</SelectLabel>
                {RANGE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

export { RANGE_OPTIONS };
