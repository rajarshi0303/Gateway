"use client";

import type { ComponentType } from "react";
import { Code2, FileJson, Radio } from "lucide-react";

import { cn } from "@/lib/utils";

export type InspectTab = "request" | "response" | "code";

const TABS: { id: InspectTab; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { id: "request", label: "Request", icon: FileJson },
  { id: "response", label: "Response", icon: Radio },
  { id: "code", label: "Code", icon: Code2 },
];

export function InspectTabs({
  active,
  onChange,
  className,
}: {
  active: InspectTab;
  onChange: (tab: InspectTab) => void;
  className?: string;
}) {
  return (
    <div className={cn("flex rounded-lg border border-border/60 bg-muted/50 p-0.5 text-xs", className)}>
      {TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-all",
            active === id
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5 shrink-0 opacity-70" />
          {label}
        </button>
      ))}
    </div>
  );
}
