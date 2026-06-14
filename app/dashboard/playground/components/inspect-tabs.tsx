"use client";

// The request/response/code segmented control, shared by the chat side panel
// and the compare per-column dialog. Only the tab strip is shared; each surface
// keeps its own container (sticky Card vs Dialog) and renders the tab bodies
// (RequestInspect / ResponseInspect / PlaygroundCode) itself.

import { cn } from "@/lib/utils";

export type InspectTab = "request" | "response" | "code";

const TABS: InspectTab[] = ["request", "response", "code"];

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
    <div className={cn("flex rounded-lg bg-muted p-0.5 text-xs", className)}>
      {TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          onClick={() => onChange(tab)}
          className={cn(
            "rounded-md px-2.5 py-1 font-medium capitalize transition-all",
            active === tab
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}
