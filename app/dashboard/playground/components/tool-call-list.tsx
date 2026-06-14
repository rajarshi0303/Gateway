"use client";

// Assistant tool-call cards, shared by the chat transcript and each compare
// column. The outer flex spacing (e.g. a top margin when text precedes the
// calls) is the caller's concern — pass it via `className`.

import { Wrench } from "lucide-react";

import { cn } from "@/lib/utils";
import { formatArguments } from "../playground-helpers";
import type { ToolCallItem } from "../types";

export function ToolCallList({
  calls,
  size = "md",
  className,
}: {
  calls: ToolCallItem[];
  size?: "sm" | "md";
  className?: string;
}) {
  const pad = size === "sm" ? "p-2" : "p-2.5";
  const headMb = size === "sm" ? "mb-1" : "mb-1.5";

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {calls.map((tc, i) => (
        <div
          key={i}
          className={cn("rounded border border-border/70 bg-muted/40 font-mono text-xs", pad)}
        >
          <div className={cn("flex items-center gap-1.5 font-semibold text-foreground", headMb)}>
            <Wrench className="size-3 text-muted-foreground" />
            {tc.name}()
          </div>
          <pre className="wrap-break-word whitespace-pre-wrap text-muted-foreground">
            {formatArguments(tc.arguments)}
          </pre>
        </div>
      ))}
    </div>
  );
}
