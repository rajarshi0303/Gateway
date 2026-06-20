"use client";

import type { ComponentType } from "react";
import { Activity, GitCompare, Layers, Zap } from "lucide-react";

import { cn } from "@/lib/utils";

function Pill({
  icon: Icon,
  label,
  active,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium sm:gap-1.5 sm:rounded-full sm:px-2.5 sm:py-1 sm:text-[11px]",
        active
          ? "border-brand-border/80 bg-brand-subtle/80 text-brand-strong"
          : "border-border/60 bg-background/80 text-muted-foreground",
      )}
    >
      <Icon className="size-2.5 shrink-0 opacity-70 sm:size-3" />
      <span className="truncate">{label}</span>
    </span>
  );
}

export function CompareContextBar({
  modelCount,
  streamMode,
  isRunning,
  hasResults,
  className,
}: {
  modelCount: number;
  streamMode: boolean;
  isRunning: boolean;
  hasResults: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto sm:gap-2",
        "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
        className,
      )}
    >
      <Pill
        icon={Layers}
        label={`${modelCount} model${modelCount === 1 ? "" : "s"}`}
        active={modelCount >= 2}
      />
      <Pill icon={GitCompare} label="Chat" />
      <Pill icon={Zap} label={streamMode ? "Stream on" : "Stream off"} active={streamMode} />
      {isRunning ? (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:text-[11px] dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
          </span>
          Running
        </span>
      ) : hasResults ? (
        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-medium text-brand-strong sm:text-[11px]">
          Results ready
        </span>
      ) : (
        <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground/80 sm:text-[11px]">
          <Activity className="size-2.5 sm:size-3" />
          Ready
        </span>
      )}
    </div>
  );
}
