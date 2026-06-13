"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  GitCompare,
  Loader2,
  Send,
  Square,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCostUsd } from "@/lib/utils";
import { PLAYGROUND_MODELS, PLAYGROUND_MODEL_GROUPS } from "../models";
import { formatArguments, modelProvider, readError } from "../playground-helpers";
import { buildPlaygroundRequest } from "../playground-request";
import { consumePlaygroundStream } from "../playground-stream";
import { usePlaygroundSettings } from "../use-playground-settings";
import { PlaygroundSettingsPanel } from "../playground-settings-panel";
import type { PromptTemplate } from "../template-state";
import type { PlaygroundNonStreamResponse, ToolCallItem, Usage } from "../types";
import type { PlaygroundSettings } from "@/lib/validations/prompt-templates";

// Up to this many models per comparison — keeps layout, cost, and rate-limit
// pressure sane while still allowing a broad sweep.
const MAX_COMPARE_MODELS = 6;

type ColumnStatus = "streaming" | "done" | "error" | "aborted";

type ColumnState = {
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
};

function modelLabel(id: string): string {
  return PLAYGROUND_MODELS.find((m) => m.id === id)?.label ?? id;
}

// Shared settings that a given model can't honour — surfaced as a per-column
// capability warning so the comparison isn't silently misleading.
function computeIgnoredSettings(model: string, s: PlaygroundSettings): string[] {
  const ignored: string[] = [];
  if (modelProvider(model) !== "anthropic") {
    if (s.extendedThinking) ignored.push("Extended thinking");
    if (s.topK.trim() !== "") ignored.push("Top K");
    if (s.serviceTier.trim() !== "") ignored.push("Service tier");
  }
  if (s.fallbackTargets.some((t) => t.model.trim().length > 0)) {
    ignored.push("Fallback may route to another model on error");
  }
  return ignored;
}

function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function CompareClient({
  initialTemplates,
}: {
  initialTemplates: PromptTemplate[];
}) {
  const settings = usePlaygroundSettings({ initialTemplates });
  const {
    currentSettings,
    selectedTemplateId,
    setSelectedTemplateId,
    compareModels: selectedModels,
    setCompareModels: setSelectedModels,
  } = settings;

  const [templates, setTemplates] = useState<PromptTemplate[]>(initialTemplates);
  const [prompt, setPrompt] = useState("");
  const [columns, setColumns] = useState<Record<string, ColumnState>>({});
  const [isRunning, setIsRunning] = useState(false);
  const abortRef = useRef<Map<string, AbortController>>(new Map());

  const anthropicSelected = selectedModels.some((m) => modelProvider(m) === "anthropic");
  const columnList = Object.values(columns);

  type ColumnPatch = Partial<ColumnState> | ((c: ColumnState) => Partial<ColumnState>);
  function patch(model: string, p: ColumnPatch) {
    setColumns((prev) => {
      const cur = prev[model];
      if (!cur) return prev;
      const delta = typeof p === "function" ? p(cur) : p;
      return { ...prev, [model]: { ...cur, ...delta } };
    });
  }

  function toggleModel(id: string) {
    setSelectedModels((prev) => {
      if (prev.includes(id)) return prev.filter((m) => m !== id);
      if (prev.length >= MAX_COMPARE_MODELS) {
        toast.error(`Compare up to ${MAX_COMPARE_MODELS} models at once.`);
        return prev;
      }
      return [...prev, id];
    });
  }

  async function runColumn(model: string, promptText: string) {
    const built = buildPlaygroundRequest(
      currentSettings,
      [{ role: "user", content: promptText }],
      { model, apiMode: "chat" },
    );
    if ("error" in built) {
      patch(model, { status: "error", error: built.error });
      return;
    }

    const controller = new AbortController();
    abortRef.current.set(model, controller);
    const start = performance.now();
    let firstToken = false;
    const markFirstToken = () => {
      if (!firstToken) {
        firstToken = true;
        patch(model, { ttftMs: performance.now() - start });
      }
    };

    try {
      const res = await fetch(built.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(built.body),
      });
      if (!res.ok) {
        patch(model, { status: "error", error: await readError(res) });
        return;
      }

      if (currentSettings.streamMode) {
        await consumePlaygroundStream(res, {
          onDelta: (delta) => {
            markFirstToken();
            patch(model, (c) => ({ content: c.content + delta }));
          },
          onToolCalls: (calls) => {
            markFirstToken();
            patch(model, { toolCalls: calls });
          },
          onUsage: (u) => {
            patch(model, {
              usage: {
                promptTokens: u.promptTokens,
                completionTokens: u.completionTokens,
                cachedTokens: u.cachedTokens,
                reasoningTokens: u.reasoningTokens,
                costUsd: u.costUsd,
              },
              finishReason: u.finishReason,
            });
          },
        });
        patch(model, { status: "done", latencyMs: performance.now() - start });
      } else {
        const data = (await res.json()) as PlaygroundNonStreamResponse;
        const total = performance.now() - start;
        patch(model, {
          content: data.content,
          toolCalls: data.toolCalls,
          usage: data.usage,
          finishReason: data.finishReason,
          status: "done",
          latencyMs: total,
          ttftMs: total,
        });
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        patch(model, { status: "aborted", latencyMs: performance.now() - start });
        return;
      }
      patch(model, {
        status: "error",
        error: err instanceof Error ? err.message : "Request failed.",
      });
    } finally {
      abortRef.current.delete(model);
    }
  }

  async function handleRun() {
    const trimmed = prompt.trim();
    if (!trimmed) {
      toast.error("Enter a prompt to compare.");
      return;
    }
    if (selectedModels.length < 2) {
      toast.error("Select at least 2 models to compare.");
      return;
    }

    setIsRunning(true);
    // Seed fresh column state in the selected order (object insertion order is
    // preserved, so columnList renders left-to-right as selected).
    const seeded: Record<string, ColumnState> = {};
    for (const m of selectedModels) {
      seeded[m] = {
        model: m,
        provider: modelProvider(m),
        label: modelLabel(m),
        content: "",
        status: "streaming",
        ignoredSettings: computeIgnoredSettings(m, currentSettings),
      };
    }
    setColumns(seeded);
    abortRef.current = new Map();

    try {
      await Promise.allSettled(selectedModels.map((m) => runColumn(m, trimmed)));
    } finally {
      setIsRunning(false);
      abortRef.current.clear();
    }
  }

  function stopAll() {
    for (const controller of abortRef.current.values()) controller.abort();
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Response copied.");
    } catch {
      toast.error("Couldn't copy to clipboard.");
    }
  }

  function exportMarkdown() {
    const cols = Object.values(columns);
    const lines: string[] = [
      "# Model Comparison",
      "",
      "**Prompt:**",
      "",
      "> " + prompt.split("\n").join("\n> "),
      "",
    ];
    for (const c of cols) {
      lines.push(`## ${c.label} (${c.provider ?? "unknown"})`, "");
      if (c.usage) {
        const parts = [
          `${c.usage.promptTokens} in`,
          `${c.usage.completionTokens} out`,
        ];
        if (c.usage.cachedTokens) parts.push(`${c.usage.cachedTokens} cached`);
        if (c.usage.reasoningTokens) parts.push(`${c.usage.reasoningTokens} reasoning`);
        lines.push(`- Tokens: ${parts.join(" · ")}`);
        lines.push(`- Cost: ${formatCostUsd(c.usage.costUsd ?? null)}`);
      }
      if (c.latencyMs !== undefined) {
        lines.push(
          `- Latency: ${Math.round(c.latencyMs)} ms` +
            (c.ttftMs !== undefined ? ` (TTFT ${Math.round(c.ttftMs)} ms)` : ""),
        );
      }
      if (c.finishReason) lines.push(`- Finish reason: ${c.finishReason}`);
      if (c.status === "error") lines.push(`- Error: ${c.error ?? "unknown"}`);
      lines.push("", "```", c.content || "(no content)", "```", "");
    }
    downloadFile("model-comparison.md", lines.join("\n"), "text/markdown");
  }

  function exportJson() {
    const payload = {
      prompt,
      settings: currentSettings,
      columns: Object.values(columns),
    };
    downloadFile("model-comparison.json", JSON.stringify(payload, null, 2), "application/json");
  }

  const hasResults = columnList.length > 0;
  const canRun = prompt.trim().length > 0 && selectedModels.length >= 2;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_5fr]">
      {/* ── Shared settings ── */}
      <PlaygroundSettingsPanel
        controller={settings}
        templatesProps={{
          templates,
          setTemplates,
          selectedId: selectedTemplateId,
          onSelect: setSelectedTemplateId,
        }}
        disabled={isRunning}
        anthropicOptionsVisible={anthropicSelected}
        showApiMode={false}
        modelSelector={
          <MultiModelSelect
            selected={selectedModels}
            onToggle={toggleModel}
            disabled={isRunning}
            max={MAX_COMPARE_MODELS}
          />
        }
      />

      {/* ── Prompt + results ── */}
      <div className="flex flex-col gap-4">
        <Card className="gap-3 py-4">
          <CardContent className="flex flex-col gap-3">
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  if (!isRunning) void handleRun();
                }
              }}
              placeholder="Type one prompt to send to all selected models…"
              className="min-h-24 resize-none text-sm"
              disabled={isRunning}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-muted-foreground">
                ⌘↵ / Ctrl+↵ to run · sends to {selectedModels.length} model
                {selectedModels.length === 1 ? "" : "s"} simultaneously
              </span>
              <div className="flex items-center gap-2">
                {hasResults && !isRunning && (
                  <>
                    <Button variant="outline" size="sm" onClick={exportMarkdown}>
                      <Download className="size-3.5" />
                      .md
                    </Button>
                    <Button variant="outline" size="sm" onClick={exportJson}>
                      <Download className="size-3.5" />
                      .json
                    </Button>
                  </>
                )}
                {isRunning ? (
                  <Button variant="outline" size="sm" onClick={stopAll}>
                    <Square className="size-3.5" />
                    Stop all
                  </Button>
                ) : (
                  <Button size="sm" onClick={handleRun} disabled={!canRun}>
                    <Send className="size-3.5" />
                    Run comparison
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {hasResults ? (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {columnList.map((col) => (
              <ResultColumn
                key={col.model}
                col={col}
                onCopy={() => copyText(col.content)}
                onStop={() => abortRef.current.get(col.model)?.abort()}
              />
            ))}
          </div>
        ) : (
          <Card className="flex min-h-[360px] items-center justify-center">
            <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
              <div className="flex size-14 items-center justify-center rounded-2xl border border-brand-border bg-brand-subtle text-brand-strong shadow-sm">
                <GitCompare className="size-6" />
              </div>
              <div className="flex flex-col gap-1.5">
                <p className="text-base font-semibold text-foreground">Compare side-by-side</p>
                <p className="mx-auto max-w-sm text-sm text-muted-foreground">
                  Pick at least two models in the settings panel, type a prompt, and
                  run it through all of them at once.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

// ── Multi-model selector (injected into the shared settings panel) ────────────

function MultiModelSelect({
  selected,
  onToggle,
  disabled,
  max,
}: {
  selected: string[];
  onToggle: (id: string) => void;
  disabled: boolean;
  max: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Models <span className="normal-case text-muted-foreground/70">(min 2)</span>
      </label>
      <div className="flex flex-col overflow-hidden rounded-lg border border-border">
        {PLAYGROUND_MODEL_GROUPS.map((group) => (
          <div key={group.key}>
            <div className="bg-muted/40 px-3 py-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {group.provider}
            </div>
            {group.models.map((m) => {
              const checked = selected.includes(m.id);
              const atCap = !checked && selected.length >= max;
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={disabled || atCap}
                  onClick={() => onToggle(m.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-40",
                    checked && "bg-brand-subtle/40",
                  )}
                >
                  <span className="text-foreground">{m.label}</span>
                  <span
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded border",
                      checked ? "border-brand bg-brand text-background" : "border-border",
                    )}
                  >
                    {checked && <Check className="size-3" />}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        {selected.length} selected · up to {max}
      </p>
    </div>
  );
}

// ── Single result column ──────────────────────────────────────────────────────

function ResultColumn({
  col,
  onCopy,
  onStop,
}: {
  col: ColumnState;
  onCopy: () => void;
  onStop: () => void;
}) {
  const totalTokens = col.usage
    ? col.usage.promptTokens + col.usage.completionTokens
    : undefined;

  return (
    <Card className="flex w-80 shrink-0 flex-col gap-0 overflow-hidden py-0">
      {/* Header */}
      <div className="flex flex-col gap-1.5 border-b border-border px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-medium text-foreground">{col.label}</span>
            <Badge variant="outline" className="shrink-0 capitalize">
              {col.provider ?? "—"}
            </Badge>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            {col.status === "streaming" ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop this model"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <Square className="size-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCopy}
                disabled={!col.content}
                aria-label="Copy response"
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
              >
                <Copy className="size-3.5" />
              </button>
            )}
          </div>
        </div>
        {col.ignoredSettings.length > 0 && (
          <div className="flex items-start gap-1 text-[10px] text-amber-600 dark:text-amber-400">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" />
            <span>Ignored: {col.ignoredSettings.join(", ")}</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-3 py-3 text-sm" style={{ maxHeight: "60vh" }}>
        {col.status === "error" ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            {col.error ?? "Request failed."}
          </div>
        ) : (
          <>
            {col.content.length > 0 && (
              <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed text-foreground">
                {col.content}
                {col.status === "streaming" && (
                  <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 animate-pulse rounded-full bg-brand-strong" />
                )}
              </pre>
            )}
            {col.toolCalls && col.toolCalls.length > 0 && (
              <div className={cn("flex flex-col gap-2", col.content.length > 0 && "mt-2")}>
                {col.toolCalls.map((tc, i) => (
                  <div key={i} className="rounded border border-border/70 bg-muted/40 p-2 font-mono text-xs">
                    <div className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
                      <Wrench className="size-3 text-muted-foreground" />
                      {tc.name}()
                    </div>
                    <pre className="wrap-break-word whitespace-pre-wrap text-muted-foreground">
                      {formatArguments(tc.arguments)}
                    </pre>
                  </div>
                ))}
              </div>
            )}
            {col.content.length === 0 &&
              (!col.toolCalls || col.toolCalls.length === 0) &&
              col.status === "streaming" && (
                <div className="flex items-center gap-1 py-1 text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span className="text-xs">Waiting…</span>
                </div>
              )}
            {col.status === "aborted" && (
              <p className="text-xs italic text-muted-foreground">Stopped.</p>
            )}
          </>
        )}
      </div>

      {/* Footer — metadata */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border bg-muted/20 px-3 py-2 text-[10px]">
        {col.latencyMs !== undefined && (
          <span className="inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-muted-foreground">
            {Math.round(col.latencyMs)} ms
            {col.ttftMs !== undefined ? ` · TTFT ${Math.round(col.ttftMs)} ms` : ""}
          </span>
        )}
        {col.usage && (
          <>
            <span className="inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-muted-foreground">
              {col.usage.promptTokens.toLocaleString()} in
              {col.usage.cachedTokens ? ` · ${col.usage.cachedTokens.toLocaleString()} cached` : ""}
            </span>
            <span className="inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-muted-foreground">
              {col.usage.completionTokens.toLocaleString()} out
              {col.usage.reasoningTokens ? ` · ${col.usage.reasoningTokens.toLocaleString()} reasoning` : ""}
            </span>
            {totalTokens !== undefined && (
              <span className="inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-muted-foreground">
                {totalTokens.toLocaleString()} total
              </span>
            )}
            <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-subtle px-1.5 py-0.5 font-semibold text-brand-strong">
              {formatCostUsd(col.usage.costUsd ?? null)}
            </span>
          </>
        )}
        {col.finishReason && (
          <span className="inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-muted-foreground">
            {col.finishReason}
          </span>
        )}
      </div>
    </Card>
  );
}
