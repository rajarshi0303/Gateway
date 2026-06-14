"use client";

// Token + cost pills, shared by the chat playground's usage row and each
// compare column footer. Renders a bare fragment of pill <span>s (no wrapper),
// so each surface keeps its own flex container and can place other badges
// (latency, finish reason) alongside.

import { cn, formatCostUsd } from "@/lib/utils";
import type { Usage } from "../types";

export function UsageBadges({
  usage,
  size = "md",
  // Chat hides the cost pill when cost is unknown; compare always shows it
  // (rendering "—" via formatCostUsd) to keep column footers aligned.
  showCostWhenMissing = false,
}: {
  usage: Usage;
  size?: "sm" | "md";
  showCostWhenMissing?: boolean;
}) {
  const pad = size === "sm" ? "px-1.5 py-0.5" : "px-2 py-0.5";
  const bg = size === "sm" ? "bg-background" : "bg-muted/40";
  const total = usage.promptTokens + usage.completionTokens;
  const showCost = showCostWhenMissing || usage.costUsd !== undefined;

  const pill = cn(
    "inline-flex items-center rounded-full border border-border font-medium text-muted-foreground",
    pad,
    bg,
  );

  return (
    <>
      <span className={pill}>
        {usage.promptTokens.toLocaleString()} in
        {usage.cachedTokens ? ` · ${usage.cachedTokens.toLocaleString()} cached` : ""}
      </span>
      <span className={pill}>
        {usage.completionTokens.toLocaleString()} out
        {usage.reasoningTokens ? ` · ${usage.reasoningTokens.toLocaleString()} reasoning` : ""}
      </span>
      <span className={pill}>{total.toLocaleString()} total</span>
      {showCost && (
        <span
          className={cn(
            "inline-flex items-center rounded-full border border-brand-border bg-brand-subtle font-semibold text-brand-strong",
            pad,
          )}
        >
          {formatCostUsd(usage.costUsd ?? null)}
        </span>
      )}
    </>
  );
}

// Token summary parts for the compare markdown export — same fields as the pills
// but plain (non-localized) so the exported figures stay copy-paste exact.
export function usageTokenParts(usage: Usage): string[] {
  const parts = [`${usage.promptTokens} in`, `${usage.completionTokens} out`];
  if (usage.cachedTokens) parts.push(`${usage.cachedTokens} cached`);
  if (usage.reasoningTokens) parts.push(`${usage.reasoningTokens} reasoning`);
  return parts;
}
