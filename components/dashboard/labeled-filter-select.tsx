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

import { PANEL_SELECT_TRIGGER_CLASS } from "./filter-toolbar-primitives";

export type LabeledFilterOption = {
  value: string;
  label: string;
  itemClassName?: string;
};

type LabeledFilterSelectBaseProps = {
  label: string;
  icon: LucideIcon;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  contentAlign?: "start" | "end" | "center";
  className?: string;
};

type LabeledFilterSelectWithOptions = LabeledFilterSelectBaseProps & {
  options: ReadonlyArray<LabeledFilterOption>;
  children?: never;
  groupedDropdown?: never;
};

type LabeledFilterSelectWithChildren = LabeledFilterSelectBaseProps & {
  options?: never;
  children: React.ReactNode;
  /** When true, children are rendered as-is (e.g. nested provider groups). */
  groupedDropdown?: boolean;
};

export function LabeledFilterSelect({
  label,
  icon: Icon,
  value,
  onValueChange,
  placeholder,
  disabled,
  options,
  children,
  groupedDropdown = false,
  contentAlign = "start",
  className,
}: LabeledFilterSelectWithOptions | LabeledFilterSelectWithChildren) {
  const resolvedPlaceholder = placeholder ?? `Select ${label.toLowerCase()}`;

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Select
        value={value || undefined}
        onValueChange={onValueChange}
        disabled={disabled}
      >
        <SelectTrigger
          size="sm"
          aria-label={label}
          className={PANEL_SELECT_TRIGGER_CLASS}
        >
          <Icon className="size-3.5 shrink-0 text-muted-foreground" />
          <SelectValue placeholder={resolvedPlaceholder} />
        </SelectTrigger>
        <SelectContent
          position="popper"
          align={contentAlign}
          className="max-h-72 min-w-(--radix-select-trigger-width) w-(--radix-select-trigger-width)"
        >
          {options ? (
            <SelectGroup>
              <SelectLabel>{label}</SelectLabel>
              {options.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className={option.itemClassName}
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ) : groupedDropdown ? (
            children
          ) : (
            <SelectGroup>
              <SelectLabel>{label}</SelectLabel>
              {children}
            </SelectGroup>
          )}
        </SelectContent>
      </Select>
    </div>
  );
}
