"use client";

import type { LucideIcon } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { CHART_FILTER_SELECT_TRIGGER_CLASS } from "./filter-toolbar-primitives";

export type ChartFilterOption<T extends string> = {
  value: T;
  label: string;
};

export function ChartFilterSelect<T extends string>({
  label,
  value,
  onValueChange,
  options,
  icon: Icon,
  ariaLabel,
  className,
}: {
  label: string;
  value: T;
  onValueChange: (value: T) => void;
  options: ReadonlyArray<ChartFilterOption<T>>;
  icon: LucideIcon;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={(next) => onValueChange(next as T)}>
      <SelectTrigger
        size="sm"
        aria-label={ariaLabel ?? label}
        className={cn(CHART_FILTER_SELECT_TRIGGER_CLASS, className)}
      >
        <Icon className="size-3.5 shrink-0 text-muted-foreground" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="end" className="min-w-44">
        <SelectGroup>
          <SelectLabel>{label}</SelectLabel>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
