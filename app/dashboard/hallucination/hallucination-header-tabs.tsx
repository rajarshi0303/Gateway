"use client";

import { ClipboardList, Settings2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type HallucinationTab = "configuration" | "evaluations";

const TABS: {
  id: HallucinationTab;
  label: string;
  icon: typeof Settings2;
}[] = [
  { id: "configuration", label: "Configuration", icon: Settings2 },
  { id: "evaluations", label: "Evaluations", icon: ClipboardList },
];

export function HallucinationHeaderTabs({
  value,
  onChange,
}: {
  value: HallucinationTab;
  onChange: (tab: HallucinationTab) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {TABS.map(({ id, label, icon: Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors focus-visible:border-input focus-visible:ring-0 focus-visible:outline-none",
              active
                ? "border-brand-border/70 bg-brand-subtle/40 text-foreground"
                : "border-border/60 bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
            )}
          >
            <Icon className="size-3.5 shrink-0" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
