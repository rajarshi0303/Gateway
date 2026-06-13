"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  GitCompare,
  Link2 as LinkIcon,
  Loader2,
  Paperclip,
  Send,
  Square,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCostUsd } from "@/lib/utils";
import { GATEWAY_HEADERS } from "@/lib/playground-gateway";
import { PLAYGROUND_MODELS, PLAYGROUND_MODEL_GROUPS, modelSupportsVision } from "../models";
import { buildUserContent, formatArguments, modelProvider, readError } from "../playground-helpers";
import { buildPlaygroundRequest } from "../playground-request";
import { consumePlaygroundStream } from "../playground-stream";
import { PlaygroundCode, buildCodeProps } from "../playground-code";
import { RequestInspect, ResponseInspect } from "../playground-inspect";
import { useImageAttachments } from "../use-image-attachments";
import { usePlaygroundSettings } from "../use-playground-settings";
import { PlaygroundSettingsPanel } from "../playground-settings-panel";
import type { PromptTemplate } from "../template-state";
import type { Attachment, Message, PlaygroundNonStreamResponse, ToolCallItem, Usage } from "../types";
import type { PlaygroundSettings } from "@/lib/validations/prompt-templates";

// Up to this many models per comparison — keeps layout, cost, and rate-limit
// pressure sane while still allowing a broad sweep.
const MAX_COMPARE_MODELS = 6;

type ColumnStatus = "idle" | "streaming" | "done" | "error" | "aborted";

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
  // Inspect/Code support — the exact per-model request payload, the captured
  // gateway response headers, and the user message that was sent (images are
  // dropped for text-only models, so this differs per column).
  requestBody?: Record<string, unknown>;
  headers?: Record<string, string>;
  userMessage?: Message;
};

function modelLabel(id: string): string {
  return PLAYGROUND_MODELS.find((m) => m.id === id)?.label ?? id;
}

// Shared settings (and shared image attachments) that a given model can't
// honour — surfaced as a per-column capability warning so the comparison isn't
// silently misleading.
function computeIgnoredSettings(
  model: string,
  s: PlaygroundSettings,
  hasImages: boolean,
): string[] {
  const ignored: string[] = [];
  if (modelProvider(model) !== "anthropic") {
    if (s.extendedThinking) ignored.push("Extended thinking");
    if (s.topK.trim() !== "") ignored.push("Top K");
    if (s.serviceTier.trim() !== "") ignored.push("Service tier");
  }
  // Images are shared across all columns; text-only models drop them.
  if (hasImages && !modelSupportsVision(model)) {
    ignored.push("Images omitted — no vision support");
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
    // Images are shared across all models, but only vision-capable ones receive
    // them; text-only models run on the prompt text alone (flagged per-column).
    const useImages = staged.length > 0 && modelSupportsVision(model);
    const content = buildUserContent(text, useImages ? staged : []);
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
    const hasImages = staged.length > 0;
    const seeded: Record<string, ColumnState> = {};
    for (const m of selectedModels) {
      seeded[m] = {
        model: m,
        provider: modelProvider(m),
        label: modelLabel(m),
        content: "",
        status: "streaming",
        ignoredSettings: computeIgnoredSettings(m, currentSettings, hasImages),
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
  const canRun =
    (prompt.trim().length > 0 || attachments.length > 0) && selectedModels.length >= 2;
  // At least one selected model can actually use the staged images.
  const anyVisionSelected = selectedModels.some((m) => modelSupportsVision(m));

  // An idle (not-yet-run) column for a selected model, so Inspect/Code can
  // preview its request and code before a run — mirroring the chat playground.
  function idleColumn(m: string): ColumnState {
    return {
      model: m,
      provider: modelProvider(m),
      label: modelLabel(m),
      content: "",
      status: "idle",
      ignoredSettings: computeIgnoredSettings(m, currentSettings, attachments.length > 0),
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
            {/* Staged image attachments — shared across all selected models */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachments.map((a) => (
                  <div key={a.id} className="group relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={a.url}
                      alt={a.name ?? "attachment"}
                      className="size-16 rounded-md border border-border object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeAttachment(a.id)}
                      disabled={isRunning}
                      className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground disabled:opacity-40"
                      aria-label="Remove attachment"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {/* Warn when images are staged but no selected model can use them */}
            {attachments.length > 0 && !anyVisionSelected && (
              <div className="flex items-start gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span>No selected model supports vision — images will be ignored by every column.</span>
              </div>
            )}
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
              className="min-h-24 resize-none text-sm"
              disabled={isRunning}
            />
            {/* Image URL input */}
            {showUrlInput && (
              <div className="flex items-center gap-2">
                <Input
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addUrlAttachment();
                    }
                  }}
                  placeholder="https://example.com/image.png"
                  className="h-8 text-xs"
                  disabled={isRunning}
                />
                <Button size="sm" variant="outline" onClick={addUrlAttachment} disabled={isRunning}>
                  Add
                </Button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files) void addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isRunning}
                  aria-label="Attach image"
                >
                  <Paperclip className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setShowUrlInput((v) => !v)}
                  disabled={isRunning}
                  aria-label="Add image URL"
                >
                  <LinkIcon className="size-3.5" />
                </Button>
                <span className="text-[11px] text-muted-foreground">
                  ⌘↵ / Ctrl+↵ to run · sends to {selectedModels.length} model
                  {selectedModels.length === 1 ? "" : "s"} simultaneously
                </span>
              </div>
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

        {!showHero ? (
          <div className="flex gap-4 overflow-x-auto pb-2">
            {displayColumns.map((col) => (
              <ResultColumn
                key={col.model}
                col={col}
                settings={currentSettings}
                gatewayUrl={gatewayUrl}
                prompt={prompt}
                attachments={attachments}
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

type InspectTab = "request" | "response" | "code";

function ResultColumn({
  col,
  settings,
  gatewayUrl,
  prompt,
  attachments,
  onCopy,
  onStop,
}: {
  col: ColumnState;
  settings: PlaygroundSettings;
  gatewayUrl: string;
  prompt: string;
  attachments: Attachment[];
  onCopy: () => void;
  onStop: () => void;
}) {
  const totalTokens = col.usage
    ? col.usage.promptTokens + col.usage.completionTokens
    : undefined;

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
    const useImages = attachments.length > 0 && modelSupportsVision(col.model);
    const content = buildUserContent(prompt.trim(), useImages ? attachments : []);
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
            <button
              type="button"
              onClick={() => openTab("request")}
              aria-label="Inspect request and response"
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Eye className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openTab("code")}
              aria-label="View code"
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Code2 className="size-3.5" />
            </button>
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

      {/* Footer — metadata (hidden until a run produces it) */}
      {col.status !== "idle" && (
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
      )}

      {/* Inspect / Code dialog — scoped to this model */}
      <Dialog open={inspectOpen} onOpenChange={setInspectOpen}>
        <DialogContent className="sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              {col.label}
              <Badge variant="outline" className="capitalize">
                {col.provider ?? "—"}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          <div className="flex rounded-lg bg-muted p-0.5 text-xs">
            {(["request", "response", "code"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  "rounded-md px-2.5 py-1 font-medium capitalize transition-all",
                  tab === t
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>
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
