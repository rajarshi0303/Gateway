"use client";

import {
  Globe,
  Loader2,
  Search,
  Server,
  SlidersHorizontal,
  Tag,
  User,
  X,
} from "lucide-react";

import { ProviderLogo } from "@/components/provider-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

import { TOOLBAR_INPUT_CLASS, TOOLBAR_SELECT_TRIGGER_CLASS } from "./filter-toolbar-primitives";

export const REQUEST_LOGS_ALL = "all" as const;

export type RequestLogsFilterState = {
  provider: string;
  status: string;
  model: string;
  env: string;
  feature: string;
  customer_user_id: string;
};

function FilterChip({
  label,
  value,
  onRemove,
}: {
  label: string;
  value: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-brand-border/70 bg-brand-subtle px-2 py-0.5 text-[11px] font-medium text-brand-strong">
      <span className="text-brand-foreground/50">{label}:</span>
      <span className="capitalize">{value}</span>
      <button
        type="button"
        onClick={onRemove}
        className="ml-0.5 rounded-sm opacity-70 transition-opacity hover:opacity-100"
        aria-label={`Remove ${label} filter`}
      >
        <X className="size-2.5" />
      </button>
    </span>
  );
}

type RequestLogsFilterToolbarProps = {
  filters: RequestLogsFilterState;
  onFiltersChange: (
    updater: (prev: RequestLogsFilterState) => RequestLogsFilterState,
  ) => void;
  activeFilterCount: number;
  onClearFilters: () => void;
  envOptions: string[];
  facetsLoading?: boolean;
  isFetching?: boolean;
  activeProvider: string;
  activeStatus: string;
  debouncedModel: string;
  debouncedFeature: string;
  debouncedCustomerUserId: string;
  actions?: React.ReactNode;
};

export function RequestLogsFilterToolbar({
  filters,
  onFiltersChange,
  activeFilterCount,
  onClearFilters,
  envOptions,
  facetsLoading = false,
  isFetching = false,
  activeProvider,
  activeStatus,
  debouncedModel,
  debouncedFeature,
  debouncedCustomerUserId,
  actions,
}: RequestLogsFilterToolbarProps) {
  const hasActiveFilters = activeFilterCount > 0;

  return (
    <div className="relative z-30 shrink-0 border-b border-border/50 bg-background">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 sm:px-4">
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

        <Select
          value={filters.provider}
          onValueChange={(value) =>
            onFiltersChange((prev) => ({ ...prev, provider: value }))
          }
        >
          <SelectTrigger
            size="sm"
            aria-label="Provider"
            className={cn(
              TOOLBAR_SELECT_TRIGGER_CLASS,
              filters.provider !== REQUEST_LOGS_ALL &&
                "border-brand-border/70 bg-brand-subtle/40 text-foreground",
            )}
          >
            <Server className="size-3.5 shrink-0 text-muted-foreground" />
            <SelectValue placeholder="All providers" />
          </SelectTrigger>
          <SelectContent position="popper" align="start" className="min-w-48">
            <SelectGroup>
              <SelectLabel>Provider</SelectLabel>
              <SelectItem value={REQUEST_LOGS_ALL}>All providers</SelectItem>
              <SelectItem value="openai">
                <span className="flex items-center gap-2">
                  <ProviderLogo provider="openai" size={16} />
                  OpenAI
                </span>
              </SelectItem>
              <SelectItem value="anthropic">
                <span className="flex items-center gap-2">
                  <ProviderLogo provider="anthropic" size={16} />
                  Anthropic
                </span>
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select
          value={filters.status}
          onValueChange={(value) =>
            onFiltersChange((prev) => ({ ...prev, status: value }))
          }
        >
          <SelectTrigger
            size="sm"
            aria-label="Status"
            className={cn(
              TOOLBAR_SELECT_TRIGGER_CLASS,
              filters.status !== REQUEST_LOGS_ALL &&
                "border-brand-border/70 bg-brand-subtle/40 text-foreground",
            )}
          >
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent position="popper" align="start" className="min-w-48">
            <SelectGroup>
              <SelectLabel>Status</SelectLabel>
              <SelectItem value={REQUEST_LOGS_ALL}>All statuses</SelectItem>
              <SelectItem value="ok">
                <span className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  OK
                </span>
              </SelectItem>
              <SelectItem value="error">
                <span className="flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-red-500" />
                  Error
                </span>
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        {facetsLoading ? (
          <div className="h-8 w-42 animate-pulse rounded-lg bg-muted" />
        ) : (
          <Select
            value={filters.env || REQUEST_LOGS_ALL}
            onValueChange={(value) =>
              onFiltersChange((prev) => ({
                ...prev,
                env: value === REQUEST_LOGS_ALL ? "" : value,
              }))
            }
          >
            <SelectTrigger
              size="sm"
              aria-label="Environment"
              className={cn(
                TOOLBAR_SELECT_TRIGGER_CLASS,
                filters.env &&
                  "border-brand-border/70 bg-brand-subtle/40 text-foreground",
              )}
            >
              <Globe className="size-3.5 shrink-0 text-muted-foreground" />
              <SelectValue placeholder="All environments" />
            </SelectTrigger>
            <SelectContent position="popper" align="start" className="min-w-48">
              <SelectGroup>
                <SelectLabel>Environment</SelectLabel>
                <SelectItem value={REQUEST_LOGS_ALL}>All environments</SelectItem>
                {envOptions.map((env) => (
                  <SelectItem key={env} value={env}>
                    {env}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}

        <Separator orientation="vertical" className="hidden h-5 sm:block" />

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className={cn(TOOLBAR_INPUT_CLASS, "w-44 pl-8", filters.model && "border-brand-border/70 bg-brand-subtle/40")}
            placeholder="Filter model…"
            value={filters.model}
            onChange={(event) =>
              onFiltersChange((prev) => ({
                ...prev,
                model: event.target.value,
              }))
            }
            aria-label="Filter by model"
          />
        </div>

        <div className="relative">
          <Tag className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className={cn(TOOLBAR_INPUT_CLASS, "w-40 pl-8", filters.feature && "border-brand-border/70 bg-brand-subtle/40")}
            placeholder="Filter feature…"
            value={filters.feature}
            onChange={(event) =>
              onFiltersChange((prev) => ({
                ...prev,
                feature: event.target.value,
              }))
            }
            aria-label="Filter by feature"
          />
        </div>

        <div className="relative">
          <User className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            className={cn(TOOLBAR_INPUT_CLASS, "w-48 pl-8", filters.customer_user_id && "border-brand-border/70 bg-brand-subtle/40")}
            placeholder="Filter customer user ID…"
            value={filters.customer_user_id}
            onChange={(event) =>
              onFiltersChange((prev) => ({
                ...prev,
                customer_user_id: event.target.value,
              }))
            }
            aria-label="Filter by customer user ID"
          />
        </div>

        {hasActiveFilters ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            aria-label="Clear all filters"
          >
            <X className="size-3.5" />
            Clear
          </Button>
        ) : null}

        <div className="ml-auto flex items-center gap-2">
          {isFetching ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Updating
            </span>
          ) : null}
          {actions}
        </div>
      </div>

      {hasActiveFilters ? (
        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/40 px-3 py-2 sm:px-4">
          <span className="mr-0.5 text-[11px] text-muted-foreground/55">
            Filtering by
          </span>
          {activeProvider ? (
            <FilterChip
              label="Provider"
              value={activeProvider}
              onRemove={() =>
                onFiltersChange((prev) => ({
                  ...prev,
                  provider: REQUEST_LOGS_ALL,
                }))
              }
            />
          ) : null}
          {activeStatus ? (
            <FilterChip
              label="Status"
              value={activeStatus}
              onRemove={() =>
                onFiltersChange((prev) => ({
                  ...prev,
                  status: REQUEST_LOGS_ALL,
                }))
              }
            />
          ) : null}
          {debouncedModel ? (
            <FilterChip
              label="Model"
              value={debouncedModel}
              onRemove={() =>
                onFiltersChange((prev) => ({ ...prev, model: "" }))
              }
            />
          ) : null}
          {filters.env ? (
            <FilterChip
              label="Env"
              value={filters.env}
              onRemove={() =>
                onFiltersChange((prev) => ({ ...prev, env: "" }))
              }
            />
          ) : null}
          {debouncedFeature ? (
            <FilterChip
              label="Feature"
              value={debouncedFeature}
              onRemove={() =>
                onFiltersChange((prev) => ({ ...prev, feature: "" }))
              }
            />
          ) : null}
          {debouncedCustomerUserId ? (
            <FilterChip
              label="Customer User ID"
              value={debouncedCustomerUserId}
              onRemove={() =>
                onFiltersChange((prev) => ({ ...prev, customer_user_id: "" }))
              }
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
