"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  Code2,
  Columns,
  Copy,
  Download,
  Eye,
  GitCompare,
  GitCompareArrows,
  Lightbulb,
  Loader2,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Square,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCostUsd } from "@/lib/utils";
import { GATEWAY_HEADERS } from "@/lib/playground-gateway";
import type { PlaygroundModelGroup } from "../models";
import {
  buildUserContent,
  EXAMPLE_PROMPTS,
  modelProvider,
  readError,
} from "../playground-helpers";
import { buildPlaygroundRequest } from "../playground-request";
import { consumePlaygroundStream } from "../playground-stream";
import { PlaygroundCode, buildCodeProps } from "../playground-code";
import { RequestInspect, ResponseInspect } from "../playground-inspect";
import { useImageAttachments } from "../use-image-attachments";
import { usePlaygroundSettings } from "../use-playground-settings";
import { PlaygroundSettingsPanel } from "../playground-settings-panel";
import { UsageBadges, usageTokenParts } from "../components/usage-badges";
import { ToolCallList } from "../components/tool-call-list";
import { CopyMessageButton } from "../components/copy-message-button";
import { MarkdownContent } from "../components/markdown-content";
import {
  ImageButtons,
  ImageUrlRow,
  StagedThumbnails,
} from "../components/image-attachment-bar";
import { InspectTabs, type InspectTab } from "../components/inspect-tabs";
import { CompareContextBar } from "./compare-context-bar";
import { CompareDiffView } from "./compare-diff-view";
import { CompareSummaryBar, getColumnHighlights } from "./compare-summary-bar";
import {
  MAX_COMPARE_MODELS,
  type ColumnState,
  type ColumnStatus,
  columnWidthClass,
  providerAccent,
  resultsLayoutClass,
} from "./compare-types";
import type { PromptTemplate } from "../template-state";
import type { Attachment, Message, PlaygroundNonStreamResponse, ToolCallItem } from "../types";
import type { PlaygroundSettings } from "@/lib/validations/prompt-templates";

// Shared settings (and shared image attachments) that a given model can't
// honour — surfaced as a per-column capability warning so the comparison isn't
// silently misleading.
function computeIgnoredSettings(
  model: string,
  s: PlaygroundSettings,
): string[] {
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
  gatewayUrl,
}: {
  initialTemplates: PromptTemplate[];
  gatewayUrl: string;
}) {
  // ── Model groups (fetched from /api/models, filtered to connected providers) ──
  const [modelGroups, setModelGroups] = useState<PlaygroundModelGroup[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);

  const fetchModels = useCallback(async () => {
    try {
      const res = await fetch("/api/models");
      if (res.ok) {
        const json = (await res.json()) as { groups: PlaygroundModelGroup[]; defaultModel: string | null };
        setModelGroups(json.groups);
      }
    } catch {
      // Non-fatal — model selector stays empty.
    } finally {
      setModelsLoading(false);
    }
  }, []);

  useEffect(() => { void fetchModels(); }, [fetchModels]);

  const settings = usePlaygroundSettings({ modelGroups, initialTemplates });
  const {
    currentSettings,
    selectedTemplateId,
    setSelectedTemplateId,
    compareModels: selectedModels,
    setCompareModels: setSelectedModels,
    streamMode,
  } = settings;

  const [templates, setTemplates] = useState<PromptTemplate[]>(initialTemplates);
  const [prompt, setPrompt] = useState("");
  const [columns, setColumns] = useState<Record<string, ColumnState>>({});
  const [isRunning, setIsRunning] = useState(false);
  const [resultsView, setResultsView] = useState<"columns" | "diff">("columns");
  const abortRef = useRef<Map<string, AbortController>>(new Map());

  // ── Shared image attachments (sent to every vision-capable column) ──────────
  const {
    attachments,
    urlInput,
    setUrlInput,
    showUrlInput,
    setShowUrlInput,
    fileInputRef,
    addFiles,
    addUrlAttachment,
    removeAttachment,
    handlePaste,
  } = useImageAttachments();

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

  async function runColumn(model: string, text: string, staged: Attachment[]) {
    const content = buildUserContent(text, staged);
    // A text-only model with images but no prompt text has nothing to send.
    if (typeof content === "string" && content.length === 0) {
      patch(model, {
        status: "error",
        error: "Add a text prompt — this model can't accept images.",
      });
      return;
    }

    const built = buildPlaygroundRequest(
      currentSettings,
      [{ role: "user", content }],
      { model, apiMode: "chat" },
    );
    if ("error" in built) {
      patch(model, { status: "error", error: built.error });
      return;
    }
    // Record the exact payload + user message for the Inspect/Code dialog.
    patch(model, { requestBody: built.body, userMessage: { role: "user", content } });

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

      // Capture gateway observability headers (request id, rate limits) for the
      // Response inspect tab — available as soon as the response resolves.
      const capturedHeaders: Record<string, string> = {};
      for (const name of GATEWAY_HEADERS) {
        const val = res.headers.get(name);
        if (val !== null) capturedHeaders[name] = val;
      }
      patch(model, { headers: capturedHeaders });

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
    const staged = attachments;
    if (!trimmed && staged.length === 0) {
      toast.error("Enter a prompt or attach an image to compare.");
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
        label: m,
        content: "",
        status: "streaming",
        ignoredSettings: computeIgnoredSettings(m, currentSettings),
      };
    }
    setColumns(seeded);
    abortRef.current = new Map();

    try {
      await Promise.allSettled(selectedModels.map((m) => runColumn(m, trimmed, staged)));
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
        lines.push(`- Tokens: ${usageTokenParts(c.usage).join(" · ")}`);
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
  const canRun =
    (prompt.trim().length > 0 || attachments.length > 0) && selectedModels.length >= 2;

  // An idle (not-yet-run) column for a selected model, so Inspect/Code can
  // preview its request and code before a run — mirroring the chat playground.
  function idleColumn(m: string): ColumnState {
    return {
      model: m,
      provider: modelProvider(m),
      label: m,
      content: "",
      status: "idle",
      ignoredSettings: computeIgnoredSettings(m, currentSettings),
    };
  }
  // Cards to render: a run's results when present, otherwise a live preview card
  // per selected model. After a run, a newly selected model still previews.
  const displayColumns: ColumnState[] =
    selectedModels.length > 0
      ? selectedModels.map((m) => columns[m] ?? idleColumn(m))
      : columnList;
  // Keep the onboarding hero only until the comparison is actually runnable.
  const showHero = selectedModels.length < 2 && columnList.length === 0;
  const scrollResults = displayColumns.length > 4;
  const columnHighlights = getColumnHighlights(displayColumns);
  const canDiff =
    displayColumns.filter((c) => c.content.trim().length > 0 && c.status !== "error").length >= 2;

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_460px]">
      {/* ── Prompt + results ── */}
      <div className="flex flex-col gap-4">
        <Card className="gap-0 overflow-hidden border-border/60 bg-background/95 py-0 shadow-md shadow-black/[0.03] backdrop-blur-sm dark:shadow-black/20">
          <CardHeader className="space-y-0 border-b border-border/60 bg-linear-to-r from-brand-subtle/40 via-brand-subtle/10 to-transparent px-3 py-2 sm:px-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <CardTitle className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground">
                <div className="flex size-6 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle shadow-sm">
                  <MessageSquare className="size-3 text-brand-strong" />
                </div>
                <span className="hidden sm:inline">Prompt</span>
              </CardTitle>
              <div className="hidden h-4 w-px shrink-0 bg-border/60 sm:block" />
              <CompareContextBar
                modelCount={selectedModels.length}
                streamMode={streamMode}
                isRunning={isRunning}
                hasResults={hasResults}
              />
              <div className="flex shrink-0 items-center gap-1">
                {hasResults && !isRunning && (
                  <>
                    <Button variant="ghost" size="sm" onClick={exportMarkdown} className="h-7 gap-1 px-2 text-xs">
                      <Download className="size-3.5" />
                      <span className="hidden sm:inline">.md</span>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={exportJson} className="h-7 gap-1 px-2 text-xs">
                      <Download className="size-3.5" />
                      <span className="hidden sm:inline">.json</span>
                    </Button>
                  </>
                )}
                {isRunning ? (
                  <Button variant="outline" size="sm" onClick={stopAll} className="h-7 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/5">
                    <Square className="size-3.5" />
                    <span className="hidden sm:inline">Stop</span>
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleRun}
                    disabled={!canRun}
                    className="h-7 gap-1.5 bg-brand-strong text-white shadow-sm hover:bg-brand-strong/90 dark:text-brand-foreground"
                  >
                    <Send className="size-3.5" />
                    <span className="hidden sm:inline">Run</span>
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 p-4">
            {selectedModels.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedModels.map((m) => (
                  <span
                    key={m}
                    className="inline-flex items-center gap-1 rounded-full border border-brand-border/70 bg-brand-subtle/60 px-2.5 py-0.5 text-[11px] font-medium text-brand-strong"
                  >
                    {m}
                    {!isRunning && (
                      <button
                        type="button"
                        onClick={() => toggleModel(m)}
                        className="rounded-full p-0.5 hover:bg-brand-subtle"
                        aria-label={`Remove ${m}`}
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}
            <StagedThumbnails
              attachments={attachments}
              onRemove={removeAttachment}
              disabled={isRunning}
            />
            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onPaste={handlePaste}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  if (!isRunning) void handleRun();
                }
              }}
              placeholder="Type one prompt to send to all selected models…"
              className="min-h-28 resize-none border-border/60 text-sm shadow-sm focus-visible:ring-brand/20"
              disabled={isRunning}
            />
            {showUrlInput && (
              <ImageUrlRow
                urlInput={urlInput}
                setUrlInput={setUrlInput}
                onAdd={addUrlAttachment}
                disabled={isRunning}
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-2">
              <div className="flex items-center gap-1.5">
                <ImageButtons
                  fileInputRef={fileInputRef}
                  onFiles={addFiles}
                  onToggleUrl={() => setShowUrlInput((v) => !v)}
                  disabled={isRunning}
                />
                <span className="hidden text-[11px] text-muted-foreground sm:inline">
                  ⌘↵ / Ctrl+↵ to run
                </span>
              </div>
              <Button
                size="sm"
                onClick={handleRun}
                disabled={!canRun || isRunning}
                className="h-8 gap-1.5 bg-brand-strong text-white sm:hidden"
              >
                <Send className="size-3.5" />
                Run comparison
              </Button>
            </div>
          </CardContent>
        </Card>

        {hasResults && !isRunning && (
          <CompareSummaryBar columns={displayColumns} />
        )}

        {!showHero && canDiff && (
          <div className="flex w-fit rounded-lg border border-border/60 bg-muted/40 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setResultsView("columns")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-all",
                resultsView === "columns"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Columns className="size-3.5" />
              Columns
            </button>
            <button
              type="button"
              onClick={() => setResultsView("diff")}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition-all",
                resultsView === "diff"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <GitCompareArrows className="size-3.5" />
              Diff
            </button>
          </div>
        )}

        {showHero ? (
          <Card className="overflow-hidden border-border/60 bg-background/95 shadow-md">
            <CardContent className="flex min-h-[400px] flex-col items-center justify-center gap-8 px-4 py-12 text-center">
              <div className="relative">
                <div className="absolute -inset-6 rounded-full bg-brand/10 blur-2xl" />
                <div className="relative flex size-20 items-center justify-center rounded-3xl border border-brand-border/80 bg-linear-to-br from-brand-subtle via-brand-subtle/60 to-background shadow-lg shadow-brand-border/30">
                  <GitCompare className="size-9 text-brand-strong" />
                </div>
              </div>
              <div className="flex max-w-md flex-col gap-2">
                <p className="text-lg font-semibold tracking-tight text-foreground">
                  Compare models side-by-side
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Select at least two models in the settings panel, write one prompt, and run it through all of them in parallel.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full border border-border/60 bg-muted/30 px-3 py-1">① Select models</span>
                <span className="text-muted-foreground/40">→</span>
                <span className="rounded-full border border-border/60 bg-muted/30 px-3 py-1">② Write prompt</span>
                <span className="text-muted-foreground/40">→</span>
                <span className="rounded-full border border-border/60 bg-muted/30 px-3 py-1">③ Run comparison</span>
              </div>
              <div className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                {EXAMPLE_PROMPTS.map((ex, idx) => {
                  const icons = [BookOpen, Code2, Sparkles, Lightbulb];
                  const Icon = icons[idx % icons.length];
                  return (
                    <button
                      key={ex.label}
                      type="button"
                      onClick={() => setPrompt(ex.prompt)}
                      disabled={isRunning}
                      className="group flex flex-col items-start gap-2.5 rounded-xl border border-border/70 bg-background/90 px-4 py-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-border hover:bg-linear-to-br hover:from-brand-subtle/60 hover:to-brand-subtle/10 hover:shadow-md disabled:opacity-50"
                    >
                      <Icon className="size-4 text-muted-foreground/60 transition-colors group-hover:text-brand-strong" />
                      <div>
                        <span className="block text-sm font-medium text-foreground group-hover:text-brand-strong">
                          {ex.label}
                        </span>
                        <span className="text-xs text-muted-foreground">{ex.description}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : resultsView === "diff" && canDiff ? (
          <CompareDiffView columns={displayColumns} />
        ) : (
          <div className={resultsLayoutClass(displayColumns.length)}>
            {displayColumns.map((col) => (
              <ResultColumn
                key={col.model}
                col={col}
                settings={currentSettings}
                gatewayUrl={gatewayUrl}
                prompt={prompt}
                attachments={attachments}
                scrollMode={scrollResults}
                isFastest={columnHighlights.fastestModel === col.model}
                isCheapest={columnHighlights.cheapestModel === col.model}
                onCopy={() => copyText(col.content)}
                onStop={() => abortRef.current.get(col.model)?.abort()}
              />
            ))}
          </div>
        )}
      </div>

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
        modelGroups={modelGroups}
        modelSelector={
          <MultiModelSelect
            selected={selectedModels}
            onToggle={toggleModel}
            disabled={isRunning}
            max={MAX_COMPARE_MODELS}
            modelGroups={modelGroups}
            modelsLoading={modelsLoading}
          />
        }
      />
    </div>
  );
}

// ── Multi-model selector (injected into the shared settings panel) ────────────

function MultiModelSelect({
  selected,
  onToggle,
  disabled,
  max,
  modelGroups,
  modelsLoading,
}: {
  selected: string[];
  onToggle: (id: string) => void;
  disabled: boolean;
  max: number;
  modelGroups: PlaygroundModelGroup[];
  modelsLoading: boolean;
}) {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();

  const visibleGroups = q
    ? modelGroups
        .map((g) => ({
          ...g,
          models: g.models.filter((m) => m.id.toLowerCase().includes(q)),
        }))
        .filter((g) => g.models.length > 0)
    : modelGroups;

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Models <span className="normal-case text-muted-foreground/70">(min 2, max {max})</span>
      </label>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((id) => (
            <span
              key={id}
              className="inline-flex items-center gap-1 rounded-full border border-brand-border/70 bg-brand-subtle/50 px-2 py-0.5 text-[11px] font-medium text-foreground"
            >
              {id}
              <button
                type="button"
                disabled={disabled}
                onClick={() => onToggle(id)}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-brand-subtle hover:text-foreground disabled:opacity-50"
                aria-label={`Remove ${id}`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-col overflow-hidden rounded-lg border border-border">
        {/* Search input */}
        <div className="flex items-center gap-2 border-b border-border px-3 py-1.5">
          <Search className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search models…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        {modelsLoading && (
          <div className="px-3 py-2 text-xs text-muted-foreground">Loading models…</div>
        )}
        {!modelsLoading && modelGroups.length === 0 && (
          <div className="px-3 py-2 text-xs text-muted-foreground">
            No models available — connect a provider key first.
          </div>
        )}
        {!modelsLoading && modelGroups.length > 0 && visibleGroups.length === 0 && (
          <div className="px-3 py-3 text-center text-xs text-muted-foreground">
            No models match your search.
          </div>
        )}
        <div className="max-h-64 overflow-y-auto">
          {visibleGroups.map((group) => (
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
                    <span className="text-foreground">{m.id}</span>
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
      </div>
      <p className="text-[11px] text-muted-foreground">
        {selected.length} selected · up to {max}
      </p>
    </div>
  );
}

// ── Single result column ──────────────────────────────────────────────────────

function StatusPill({ status }: { status: ColumnStatus }) {
  const styles: Record<ColumnStatus, string> = {
    idle: "border-border/60 bg-muted/30 text-muted-foreground",
    streaming: "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400",
    done: "border-border/60 bg-background text-muted-foreground",
    error: "border-destructive/30 bg-destructive/5 text-destructive",
    aborted: "border-border/60 bg-muted/30 text-muted-foreground",
  };
  const labels: Record<ColumnStatus, string> = {
    idle: "Idle",
    streaming: "Streaming",
    done: "Complete",
    error: "Error",
    aborted: "Stopped",
  };
  return (
    <span className={cn("inline-flex w-fit items-center rounded-full border px-2 py-0.5 text-[10px] font-medium", styles[status])}>
      {status === "streaming" && (
        <span className="relative mr-1 flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
      )}
      {labels[status]}
    </span>
  );
}

function ResultColumn({
  col,
  settings,
  gatewayUrl,
  prompt,
  attachments,
  scrollMode,
  isFastest,
  isCheapest,
  onCopy,
  onStop,
}: {
  col: ColumnState;
  settings: PlaygroundSettings;
  gatewayUrl: string;
  prompt: string;
  attachments: Attachment[];
  scrollMode: boolean;
  isFastest: boolean;
  isCheapest: boolean;
  onCopy: () => void;
  onStop: () => void;
}) {
  const [inspectOpen, setInspectOpen] = useState(false);
  const [tab, setTab] = useState<InspectTab>("request");

  function openTab(t: InspectTab) {
    setTab(t);
    setInspectOpen(true);
  }

  // After a run the recorded payload/message are authoritative (what was sent).
  // Before a run, build a live preview from the current prompt + settings so
  // Inspect/Code work without running — the way the chat playground does.
  let dialogBody: Record<string, unknown> | null = col.requestBody ?? null;
  let dialogMessages: Message[] = col.userMessage ? [col.userMessage] : [];
  if (inspectOpen && col.requestBody === undefined) {
    const content = buildUserContent(prompt.trim(), attachments);
    const hasContent = !(typeof content === "string" && content.length === 0);
    if (hasContent) {
      const built = buildPlaygroundRequest(settings, [{ role: "user", content }], {
        model: col.model,
        apiMode: "chat",
      });
      if (!("error" in built)) {
        dialogBody = built.body;
        dialogMessages = [{ role: "user", content }];
      }
    }
  }

  return (
    <Card
      className={cn(
        "flex flex-col gap-0 overflow-hidden border-border/60 py-0 shadow-md shadow-black/[0.02] dark:shadow-black/15",
        "border-l-[3px]",
        providerAccent(col.provider),
        columnWidthClass(scrollMode),
      )}
    >
      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-border/60 bg-muted/15 px-3 py-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-foreground">{col.label}</span>
              <Badge variant="outline" className="shrink-0 capitalize text-[10px]">
                {col.provider ?? "—"}
              </Badge>
              {isFastest && col.status === "done" && (
                <Badge className="shrink-0 border-0 bg-amber-100 text-[10px] text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                  Fastest
                </Badge>
              )}
              {isCheapest && col.status === "done" && (
                <Badge className="shrink-0 border-0 bg-brand-subtle text-[10px] text-brand-strong">
                  Cheapest
                </Badge>
              )}
            </div>
            {col.status !== "idle" && (
              <StatusPill status={col.status} />
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => openTab("request")}
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground"
            >
              <Eye className="size-3.5" />
              <span className="hidden lg:inline">Inspect</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => openTab("code")}
              className="h-7 gap-1 px-2 text-[11px] text-muted-foreground"
            >
              <Code2 className="size-3.5" />
              <span className="hidden lg:inline">Code</span>
            </Button>
            {col.status === "streaming" ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onStop}
                className="h-7 px-2 text-muted-foreground"
                aria-label="Stop this model"
              >
                <Square className="size-3.5" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onCopy}
                disabled={!col.content}
                className="h-7 px-2 text-muted-foreground disabled:opacity-40"
                aria-label="Copy response"
              >
                <Copy className="size-3.5" />
              </Button>
            )}
          </div>
        </div>
        {col.ignoredSettings.length > 0 && (
          <div className="flex items-start gap-1.5 rounded-md border border-amber-200/60 bg-amber-50/80 px-2 py-1.5 text-[10px] text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
            <AlertTriangle className="mt-0.5 size-3 shrink-0" />
            <span>Ignored: {col.ignoredSettings.join(", ")}</span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="min-h-[200px] flex-1 overflow-y-auto bg-linear-to-b from-muted/10 to-background px-3 py-3 text-sm" style={{ maxHeight: scrollMode ? "60vh" : "50vh" }}>
        {col.status === "idle" ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center text-muted-foreground">
            <GitCompare className="size-6 text-muted-foreground/30" />
            <p className="text-xs">
              Not run yet — use Inspect or Code above to preview this model&apos;s request.
            </p>
          </div>
        ) : col.status === "error" ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            {col.error ?? "Request failed."}
          </div>
        ) : (
          <div className="group/col flex flex-col gap-1">
            {col.content.length > 0 && (
              <>
                {col.status === "streaming" ? (
                  <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed text-foreground">
                    {col.content}
                    <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 animate-pulse rounded-full bg-brand-strong" />
                  </pre>
                ) : (
                  <MarkdownContent content={col.content} />
                )}
                {col.status !== "streaming" && (
                  <CopyMessageButton text={col.content} className="self-start opacity-100 sm:opacity-0 sm:group-hover/col:opacity-100" />
                )}
              </>
            )}
            {col.toolCalls && col.toolCalls.length > 0 && (
              <ToolCallList
                calls={col.toolCalls}
                size="sm"
                className={cn(col.content.length > 0 && "mt-2")}
              />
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
          </div>
        )}
      </div>

      {/* Footer — metadata (hidden until a run produces it) */}
      {col.status !== "idle" && (
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 bg-muted/20 px-3 py-2 text-[10px]">
        {col.latencyMs !== undefined && (
          <span className="inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-muted-foreground">
            {Math.round(col.latencyMs)} ms
            {col.ttftMs !== undefined ? ` · TTFT ${Math.round(col.ttftMs)} ms` : ""}
          </span>
        )}
        {col.usage && <UsageBadges usage={col.usage} size="sm" showCostWhenMissing />}
        {col.finishReason && (
          <span className="inline-flex items-center rounded-full border border-border bg-background px-1.5 py-0.5 font-medium text-muted-foreground">
            {col.finishReason}
          </span>
        )}
      </div>
      )}

      {/* Inspect / Code dialog — scoped to this model */}
      <Dialog open={inspectOpen} onOpenChange={setInspectOpen}>
        <DialogContent className="gap-4 sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Eye className="size-4 text-brand-strong" />
              {col.label}
              <Badge variant="outline" className="capitalize">
                {col.provider ?? "—"}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          <InspectTabs active={tab} onChange={setTab} />
          <div className="max-h-[70vh] overflow-auto">
            {tab === "request" && <RequestInspect body={dialogBody} />}
            {tab === "response" && (
              <ResponseInspect
                data={
                  col.usage
                    ? {
                        content: col.content,
                        toolCalls: col.toolCalls,
                        usage: col.usage,
                        headers: col.headers ?? {},
                      }
                    : null
                }
              />
            )}
            {tab === "code" && (
              <PlaygroundCode
                headless
                {...buildCodeProps(settings, {
                  model: col.model,
                  gatewayUrl,
                  messages: dialogMessages,
                  apiMode: "chat",
                })}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
