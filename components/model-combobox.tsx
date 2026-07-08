"use client";

import * as React from "react";
import { Check, ChevronDown, Search } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { AUTO_MODEL } from "@/app/dashboard/playground/models";
import type { PlaygroundModelGroup } from "@/app/dashboard/playground/models";

export type ModelComboboxValueMode = "model" | "provider_model";

interface ModelComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  modelGroups: PlaygroundModelGroup[];
  modelsLoading?: boolean;
  isResponsesMode?: boolean;
  /** When false, hides the Auto (Intelligent Routing) option. Default true. */
  includeAuto?: boolean;
  /**
   * `model` — store/compare by model id (Playground default).
   * `provider_model` — store/compare as `provider/model` (e.g. budget fallback).
   */
  valueMode?: ModelComboboxValueMode;
  placeholder?: string;
  disabled?: boolean;
  triggerClassName?: string;
}

function optionValue(
  providerKey: string,
  modelId: string,
  valueMode: ModelComboboxValueMode,
): string {
  return valueMode === "provider_model" ? `${providerKey}/${modelId}` : modelId;
}

export function ModelCombobox({
  value,
  onValueChange,
  modelGroups,
  modelsLoading = false,
  isResponsesMode = false,
  includeAuto = true,
  valueMode = "model",
  placeholder = "Select a model",
  disabled = false,
  triggerClassName,
}: ModelComboboxProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement>(null);

  const q = search.trim().toLowerCase();

  const visibleGroups = React.useMemo(() => {
    const groups = modelGroups.filter(
      (g) => !isResponsesMode || g.key === "openai",
    );
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        models: g.models.filter(
          (m) =>
            m.id.toLowerCase().includes(q) ||
            g.provider.toLowerCase().includes(q) ||
            g.key.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.models.length > 0);
  }, [modelGroups, isResponsesMode, q]);

  const showAuto =
    includeAuto &&
    !isResponsesMode &&
    valueMode === "model" &&
    (!q ||
      AUTO_MODEL.id.includes(q) ||
      AUTO_MODEL.label.toLowerCase().includes(q));

  const displayLabel = React.useMemo(() => {
    if (!value) return null;
    if (includeAuto && valueMode === "model" && value === AUTO_MODEL.id) {
      return AUTO_MODEL.label;
    }
    if (valueMode === "provider_model") {
      const slash = value.indexOf("/");
      if (slash > 0) return value.slice(slash + 1);
    }
    for (const g of modelGroups) {
      if (g.models.some((m) => m.id === value)) return value;
      if (
        valueMode === "provider_model" &&
        g.models.some((m) => optionValue(g.key, m.id, valueMode) === value)
      ) {
        const slash = value.indexOf("/");
        return slash > 0 ? value.slice(slash + 1) : value;
      }
    }
    return value;
  }, [value, modelGroups, includeAuto, valueMode]);

  function handleOpen(next: boolean) {
    setOpen(next);
    if (next) {
      setTimeout(() => inputRef.current?.focus(), 15);
    } else {
      setSearch("");
    }
  }

  function handleSelect(id: string) {
    onValueChange(id);
    setOpen(false);
    setSearch("");
  }

  const isEmpty = !modelsLoading && visibleGroups.length === 0 && !showAuto;

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled || modelsLoading}
          aria-expanded={open}
          className={cn(
            "flex h-8 w-full items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent px-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30",
            !displayLabel && "text-muted-foreground",
            triggerClassName,
          )}
        >
          <span className={cn("truncate", displayLabel && "font-mono text-xs sm:text-sm")}>
            {modelsLoading
              ? "Loading models…"
              : (displayLabel ?? placeholder)}
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        className="w-(--radix-popover-trigger-width) p-0"
        align="start"
      >
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <Search className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search models…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="max-h-64 overflow-y-auto p-1">
          {showAuto && (
            <div>
              <p className="px-2 pt-1.5 pb-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Intelligent Routing
              </p>
              <ModelOption
                label={AUTO_MODEL.label}
                selected={value === AUTO_MODEL.id}
                onSelect={() => handleSelect(AUTO_MODEL.id)}
              />
            </div>
          )}

          {visibleGroups.map((g) => (
            <div key={g.key}>
              <p className="px-2 pt-1.5 pb-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {g.provider}
              </p>
              {g.models.map((m) => {
                const id = optionValue(g.key, m.id, valueMode);
                return (
                  <ModelOption
                    key={id}
                    label={m.id}
                    selected={value === id}
                    onSelect={() => handleSelect(id)}
                  />
                );
              })}
            </div>
          ))}

          {isEmpty && (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">
              {modelGroups.length === 0
                ? "No models available — connect a provider key first."
                : "No models match your search."}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ModelOption({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 font-mono text-xs transition-colors hover:bg-accent hover:text-accent-foreground sm:text-sm",
        selected && "bg-accent/50",
      )}
    >
      <span className="truncate">{label}</span>
      {selected && <Check className="size-3.5 shrink-0 text-foreground" />}
    </button>
  );
}
