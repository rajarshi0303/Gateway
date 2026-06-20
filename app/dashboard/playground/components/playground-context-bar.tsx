"use client";

import type { ComponentType } from "react";
import { Activity, Layers, MessageSquare, Radio, Zap } from "lucide-react";

import { cn } from "@/lib/utils";
import { AUTO_MODEL } from "../models";

type Props = {
  model: string;
  apiMode: "chat" | "responses";
  streamMode: boolean;
  messageCount: number;
  isStreaming: boolean;
  className?: string;
  /** inline = pills only, for embedding in the conversation header row */
  variant?: "bar" | "inline";
};

function Pill({
  icon: Icon,
  label,
  active,
  className,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium sm:gap-1.5 sm:rounded-full sm:px-2.5 sm:py-1 sm:text-[11px]",
        active
          ? "border-brand-border/80 bg-brand-subtle/80 text-brand-strong"
          : "border-border/60 bg-background/80 text-muted-foreground",
        className,
      )}
    >
      <Icon className="size-2.5 shrink-0 opacity-70 sm:size-3" />
      <span className="truncate">{label}</span>
    </span>
  );
}

function StatusBadge({
  isStreaming,
  messageCount,
}: {
  isStreaming: boolean;
  messageCount: number;
}) {
  if (isStreaming) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 sm:text-[11px] dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
        Generating
      </span>
    );
  }

  if (messageCount === 0) {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground/80 sm:text-[11px]">
        <Activity className="size-2.5 sm:size-3" />
        Ready
      </span>
    );
  }

  return null;
}

export function PlaygroundContextBar({
  model,
  apiMode,
  streamMode,
  messageCount,
  isStreaming,
  className,
  variant = "bar",
}: Props) {
  const modelLabel = model === AUTO_MODEL.id ? AUTO_MODEL.label : model;

  const pills = (
    <>
      <Pill icon={Layers} label={modelLabel} active />
      <Pill
        icon={Radio}
        label={apiMode === "chat" ? "Chat" : "Responses"}
      />
      <Pill
        icon={Zap}
        label={streamMode ? "Stream on" : "Stream off"}
        active={streamMode}
      />
      {messageCount > 0 && (
        <Pill
          icon={MessageSquare}
          label={`${messageCount} msg${messageCount === 1 ? "" : "s"}`}
          className="hidden sm:inline-flex"
        />
      )}
    </>
  );

  if (variant === "inline") {
    return (
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto sm:gap-2",
          "[scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden",
          className,
        )}
      >
        {pills}
        <StatusBadge isStreaming={isStreaming} messageCount={messageCount} />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-border/50 bg-muted/20 px-4 py-2",
        className,
      )}
    >
      {pills}
      <StatusBadge isStreaming={isStreaming} messageCount={messageCount} />
    </div>
  );
}
