import type { Message, ToolCallItem, Usage } from "../types";

export type ColumnStatus = "idle" | "streaming" | "done" | "error" | "aborted";

export type ColumnState = {
  model: string;
  provider: "openai" | "anthropic" | "google" | null;
  label: string;
  content: string;
  toolCalls?: ToolCallItem[];
  usage?: Usage;
  finishReason?: string;
  latencyMs?: number;
  ttftMs?: number;
  status: ColumnStatus;
  error?: string;
  ignoredSettings: string[];
  requestBody?: Record<string, unknown>;
  headers?: Record<string, string>;
  userMessage?: Message;
};

export const MAX_COMPARE_MODELS = 6;

export function providerAccent(provider: ColumnState["provider"]) {
  switch (provider) {
    case "openai":
      return "border-l-emerald-500/70";
    case "anthropic":
      return "border-l-orange-500/70";
    case "google":
      return "border-l-blue-500/70";
    default:
      return "border-l-border";
  }
}

export function resultsLayoutClass(count: number) {
  if (count <= 4) {
    return cnGrid(count);
  }
  return "flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory";
}

function cnGrid(count: number) {
  if (count === 1) return "grid grid-cols-1 gap-4";
  if (count === 2) return "grid grid-cols-1 gap-4 sm:grid-cols-2";
  return "grid grid-cols-1 gap-4 sm:grid-cols-2";
}

export function columnWidthClass(scrollMode: boolean) {
  return scrollMode ? "w-80 shrink-0 snap-start" : "min-w-0 w-full";
}
