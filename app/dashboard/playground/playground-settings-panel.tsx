"use client";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import {
  Braces,
  ChevronDown,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Wrench,
  X,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { PlaygroundModelGroup } from "./models";
import { modelProvider, TOOL_PRESETS } from "./playground-helpers";
import { PlaygroundTemplates } from "./playground-templates";
import type { PlaygroundSettingsController } from "./use-playground-settings";
import type { PromptTemplate } from "./template-state";
import type { ProviderId } from "./types";

type TemplatesProps = {
  templates: PromptTemplate[];
  setTemplates: Dispatch<SetStateAction<PromptTemplate[]>>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
};

// The full playground settings panel, shared by the chat client and the compare
// client. The model selector is injected via `modelSelector` (single select for
// chat, multi-select for compare). `anthropicOptionsVisible` controls the
// Anthropic-only Provider Options section so compare can show it when ANY
// selected model is Anthropic, while chat keys it off its single model.
export function PlaygroundSettingsPanel({
  controller,
  templatesProps,
  modelSelector,
  disabled,
  anthropicOptionsVisible,
  showApiMode = true,
  modelGroups,
}: {
  controller: PlaygroundSettingsController;
  templatesProps: TemplatesProps;
  modelSelector: ReactNode;
  disabled: boolean;
  anthropicOptionsVisible: boolean;
  // Compare forces Chat Completions (cross-provider), so it hides this toggle.
  showApiMode?: boolean;
  modelGroups: PlaygroundModelGroup[];
}) {
  const {
    model,
    system, setSystem,
    temperature, setTemperature,
    maxTokens, setMaxTokens,
    topP, setTopP,
    retries, setRetries,
    totalTimeoutSec, setTotalTimeoutSec,
    perAttemptTimeoutSec, setPerAttemptTimeoutSec,
    fallbackTargets, setFallbackTargets,
    responseFormatMode, setResponseFormatMode,
    jsonSchemaName, setJsonSchemaName,
    jsonSchemaText, setJsonSchemaText,
    tools, setTools,
    toolChoice, setToolChoice,
    extendedThinking, setExtendedThinking,
    thinkingBudget, setThinkingBudget,
    topK, setTopK,
    serviceTier, setServiceTier,
    metadataTags, setMetadataTags,
    apiMode, isResponsesMode, handleApiModeChange,
    streamMode, setStreamMode,
    showReliability, setShowReliability,
    showProviderOptions, setShowProviderOptions,
    showMetadata, setShowMetadata,
    showResponseFormat, setShowResponseFormat,
    showTools, setShowTools,
    currentSettings, applySettings, resetSettings,
  } = controller;

  // Keyed by provider key — replaces the old static fallbackModelsByProvider constant.
  const fallbackModelsByProvider = Object.fromEntries(
    modelGroups.map((g) => [g.key, g.models]),
  ) as Record<"openai" | "anthropic", { id: string }[]>;

  // Preserve the verbatim JSX from the original chat client by aliasing the
  // "busy" prop to the local name the markup uses.
  const isStreaming = disabled;

  return (
    <Card className="lg:sticky lg:top-6 h-fit gap-0 overflow-hidden border-border/60 py-0 shadow-sm">
      <CardHeader className="border-b border-border/60 bg-linear-to-r from-muted/60 to-transparent py-3">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-foreground">
          <div className="flex size-6 items-center justify-center rounded-lg border border-border/60 bg-background shadow-sm">
            <SlidersHorizontal className="size-3 text-muted-foreground" />
          </div>
          Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-4">
        {/* ── Templates ── */}
        <PlaygroundTemplates
          templates={templatesProps.templates}
          setTemplates={templatesProps.setTemplates}
          selectedId={templatesProps.selectedId}
          onSelect={templatesProps.onSelect}
          currentSettings={currentSettings}
          onApply={applySettings}
          onReset={resetSettings}
        />

        {/* ── API Mode ── */}
        {showApiMode && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">API Mode</label>
            <div className="flex rounded-lg bg-muted p-0.5 text-xs">
              {(["chat", "responses"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => { if (!isStreaming) handleApiModeChange(mode); }}
                  disabled={isStreaming}
                  className={cn(
                    "flex-1 rounded-md px-3 py-1.5 text-center font-medium transition-all disabled:opacity-50",
                    apiMode === mode
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {mode === "chat" ? "Chat Completions" : "Responses API"}
                </button>
              ))}
            </div>
            {isResponsesMode && (
              <p className="text-[11px] text-muted-foreground">
                OpenAI models only · No multi-provider fallback
              </p>
            )}
          </div>
        )}

        {/* ── Model selector (injected by the page) ── */}
        {modelSelector}

        {/* ── Generation parameters ── */}
        <div className="flex flex-col gap-0 overflow-hidden rounded-lg border border-border">
          {/* Temperature */}
          <div className="flex items-center gap-3 px-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-xs font-medium text-foreground">Temperature</span>
              <span className="text-[11px] text-muted-foreground">
                {modelProvider(model) === "anthropic" ? "0 – 1" : "0 – 2"}
              </span>
            </div>
            <Input
              type="number"
              value={temperature}
              onChange={(e) => setTemperature(e.target.value)}
              placeholder="1"
              min={0}
              max={modelProvider(model) === "anthropic" ? 1 : 2}
              step={0.1}
              disabled={isStreaming}
              className="h-8 w-20 shrink-0 text-right text-xs"
            />
          </div>
          <div className="border-t border-border/60" />
          {/* Max tokens */}
          <div className="flex items-center gap-3 px-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-xs font-medium text-foreground">Max tokens</span>
              <span className="text-[11px] text-muted-foreground">1 – 16 384</span>
            </div>
            <Input
              type="number"
              value={maxTokens}
              onChange={(e) => setMaxTokens(e.target.value)}
              placeholder="default"
              min={1}
              max={16384}
              step={1}
              disabled={isStreaming}
              className="h-8 w-20 shrink-0 text-right text-xs"
            />
          </div>
          <div className="border-t border-border/60" />
          {/* Top P */}
          <div className="flex items-center gap-3 px-3 py-2.5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-xs font-medium text-foreground">Top P</span>
              <span className="text-[11px] text-muted-foreground">0 – 1</span>
            </div>
            <Input
              type="number"
              value={topP}
              onChange={(e) => setTopP(e.target.value)}
              placeholder="1"
              min={0}
              max={1}
              step={0.01}
              disabled={isStreaming}
              className="h-8 w-20 shrink-0 text-right text-xs"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              System Prompt
            </label>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
              optional
            </span>
          </div>
          <Textarea
            value={system}
            onChange={(e) => setSystem(e.target.value)}
            placeholder="You are a helpful assistant."
            className="min-h-20 resize-none text-sm"
            disabled={isStreaming}
          />
        </div>

        {/* ── Streaming toggle ── */}
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-medium text-foreground">Streaming</span>
            <span className="text-[11px] text-muted-foreground">Tokens arrive progressively</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={streamMode}
            onClick={() => { if (!isStreaming) setStreamMode((v) => !v); }}
            disabled={isStreaming}
            className={cn(
              "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors disabled:opacity-50",
              streamMode ? "bg-brand" : "bg-muted-foreground/30",
            )}
          >
            <span
              className={cn(
                "pointer-events-none inline-block size-4 rounded-full bg-background shadow transition-transform",
                streamMode ? "translate-x-4" : "translate-x-0",
              )}
            />
          </button>
        </div>

        {/* ── Response Format ── */}
        <div className="border-t border-border/50 pt-3">
          <button
            type="button"
            onClick={() => setShowResponseFormat((v) => !v)}
            className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            <span className="flex items-center gap-2">
              <Braces className="size-3.5 text-muted-foreground" />
              Response Format
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 text-muted-foreground transition-transform duration-200",
                showResponseFormat && "rotate-180",
              )}
            />
          </button>

          {showResponseFormat && (
            <div className="mt-3 flex flex-col gap-3">
              {/* Mode selector */}
              <div className="flex rounded-md border border-border text-xs overflow-hidden">
                {(["off", "json_object", "json_schema"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => { if (!isStreaming) setResponseFormatMode(mode); }}
                    disabled={isStreaming}
                    className={cn(
                      "flex-1 px-2 py-1.5 text-center transition-colors disabled:opacity-50",
                      mode !== "off" && "border-l border-border",
                      responseFormatMode === mode
                        ? "bg-foreground font-medium text-background"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {mode === "off" ? "None" : mode === "json_object" ? "JSON Object" : "JSON Schema"}
                  </button>
                ))}
              </div>

              {/* JSON Schema sub-controls */}
              {responseFormatMode === "json_schema" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-foreground">Schema name</label>
                    <Input
                      value={jsonSchemaName}
                      onChange={(e) => setJsonSchemaName(e.target.value)}
                      placeholder="response"
                      disabled={isStreaming}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-foreground">JSON Schema</label>
                    <Textarea
                      value={jsonSchemaText}
                      onChange={(e) => setJsonSchemaText(e.target.value)}
                      placeholder={'{\n  "type": "object",\n  "properties": {\n    "answer": { "type": "string" }\n  },\n  "required": ["answer"]\n}'}
                      className="min-h-32 font-mono text-xs"
                      disabled={isStreaming}
                    />
                  </div>
                </>
              )}

              {/* Provider compatibility note */}
              {responseFormatMode !== "off" && (
                <p className="text-[11px] text-muted-foreground">
                  {responseFormatMode === "json_schema"
                    ? "Strictly enforced on OpenAI gpt-4o / o-series. Anthropic receives a best-effort system prompt instruction."
                    : "Enforced on OpenAI models. Anthropic receives a best-effort system prompt instruction."}
                </p>
              )}
            </div>
          )}
        </div>

        {/* ── Tools ── */}
        <div className="border-t border-border/50 pt-3">
          <button
            type="button"
            onClick={() => setShowTools((v) => !v)}
            className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            <span className="flex items-center gap-2">
              <Wrench className="size-3.5 text-muted-foreground" />
              Tools
              {tools.filter((t) => t.name.trim()).length > 0 && (
                <span className="rounded-full bg-foreground px-1.5 py-0.5 text-[10px] font-semibold text-background">
                  {tools.filter((t) => t.name.trim()).length}
                </span>
              )}
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 text-muted-foreground transition-transform duration-200",
                showTools && "rotate-180",
              )}
            />
          </button>

          {showTools && (
            <div className="mt-3 flex flex-col gap-3">
              <p className="text-[11px] text-muted-foreground">
                Functions the model can call — routed natively on OpenAI and Anthropic.
              </p>

              {/* Example presets — shown when no tools are defined yet */}
              {tools.length === 0 && (
                <div className="flex flex-col gap-1.5">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    Start with an example
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {TOOL_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setTools([{ ...preset.tool }])}
                        disabled={isStreaming}
                        className="flex items-center gap-1 rounded-md border border-border bg-muted/30 px-2 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-brand-border hover:bg-brand-subtle/60 hover:text-brand-strong disabled:opacity-50"
                      >
                        <Wrench className="size-2.5 shrink-0" />
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tools.map((tool, i) => (
                <div key={i} className="overflow-hidden rounded-lg border border-border">
                  {/* ── Tool header ── */}
                  <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-3 py-2">
                    <Wrench className="size-3 shrink-0 text-muted-foreground" />
                    <Input
                      value={tool.name}
                      onChange={(e) =>
                        setTools((prev) =>
                          prev.map((t, j) => j === i ? { ...t, name: e.target.value } : t),
                        )
                      }
                      placeholder="function_name"
                      className="h-6 flex-1 border-0 bg-transparent p-0 font-mono text-xs shadow-none focus-visible:ring-0"
                      disabled={isStreaming}
                    />
                    <button
                      type="button"
                      onClick={() => setTools((prev) => prev.filter((_, j) => j !== i))}
                      disabled={isStreaming}
                      className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>

                  {/* ── Description ── */}
                  <div className="border-b border-border/60 px-3 py-2">
                    <Input
                      value={tool.description}
                      onChange={(e) =>
                        setTools((prev) =>
                          prev.map((t, j) => j === i ? { ...t, description: e.target.value } : t),
                        )
                      }
                      placeholder="What does this function do? (optional)"
                      className="h-6 border-0 bg-transparent p-0 text-xs text-muted-foreground shadow-none placeholder:text-muted-foreground/50 focus-visible:ring-0"
                      disabled={isStreaming}
                    />
                  </div>

                  {/* ── Parameters ── */}
                  <div className="flex flex-col gap-0">
                    <div className="flex items-center justify-between border-b border-border/60 bg-muted/20 px-3 py-1.5">
                      <span className="font-mono text-[10px] font-medium text-muted-foreground">
                        parameters
                      </span>
                      <span className="text-[10px] text-muted-foreground/60">JSON Schema</span>
                    </div>
                    <Textarea
                      value={tool.parametersText}
                      onChange={(e) =>
                        setTools((prev) =>
                          prev.map((t, j) => j === i ? { ...t, parametersText: e.target.value } : t),
                        )
                      }
                      placeholder={'{\n  "type": "object",\n  "properties": {\n    "location": { "type": "string" }\n  },\n  "required": ["location"]\n}'}
                      className="min-h-68 rounded-none border-0 bg-muted/10 font-mono text-xs shadow-none focus-visible:ring-0"
                      disabled={isStreaming}
                    />
                  </div>
                </div>
              ))}

              {tools.length < 16 && (
                <button
                  type="button"
                  onClick={() =>
                    setTools((prev) => [...prev, { name: "", description: "", parametersText: "" }])
                  }
                  disabled={isStreaming}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border py-2 text-xs text-muted-foreground transition-colors hover:border-brand-border hover:bg-brand-subtle/40 hover:text-brand-strong disabled:opacity-50"
                >
                  <Plus className="size-3.5" />
                  Add tool
                </button>
              )}

              {/* Tool choice — only shown when tools are defined */}
              {tools.some((t) => t.name.trim()) && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    Tool choice
                  </label>
                  <div className="flex rounded-lg bg-muted p-0.5 text-xs">
                    {(["auto", "required", "none"] as const).map((choice) => (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => { if (!isStreaming) setToolChoice(choice); }}
                        disabled={isStreaming}
                        className={cn(
                          "flex-1 rounded-md px-2 py-1.5 text-center capitalize font-medium transition-all disabled:opacity-50",
                          toolChoice === choice
                            ? "bg-background text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {choice}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        if (isStreaming) return;
                        const first = tools.find((t) => t.name.trim());
                        if (first) setToolChoice({ type: "function", function: { name: first.name.trim() } });
                      }}
                      disabled={isStreaming}
                      className={cn(
                        "flex-1 rounded-md px-2 py-1.5 text-center font-medium transition-all disabled:opacity-50",
                        typeof toolChoice === "object"
                          ? "bg-background text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      Force
                    </button>
                  </div>
                  {typeof toolChoice === "object" && (
                    <Select
                      value={toolChoice.function.name}
                      onValueChange={(name) =>
                        setToolChoice({ type: "function", function: { name } })
                      }
                      disabled={isStreaming}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue placeholder="Select a tool" />
                      </SelectTrigger>
                      <SelectContent>
                        {tools
                          .filter((t) => t.name.trim())
                          .map((t) => (
                            <SelectItem key={t.name.trim()} value={t.name.trim()}>
                              {t.name.trim()}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── Provider Options (Anthropic only) ── */}
        {anthropicOptionsVisible && (
          <div className="border-t border-border/50 pt-3">
            <button
              type="button"
              onClick={() => setShowProviderOptions((v) => !v)}
              className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="size-3.5 text-muted-foreground" />
                Provider Options
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 text-muted-foreground transition-transform duration-200",
                  showProviderOptions && "rotate-180",
                )}
              />
            </button>

            {showProviderOptions && (
              <div className="mt-3 flex flex-col gap-3">
                <p className="text-[11px] text-muted-foreground">
                  Prompt caching requires <code className="font-mono">cache_control</code> markers on messages, which the playground does not expose. Cached token counts will appear in usage stats only when the gateway applies automatic caching.
                </p>
                {/* Extended Thinking */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <label className="text-xs font-medium text-foreground">
                      Extended Thinking
                    </label>
                    <span className="text-[11px] text-muted-foreground">
                      Chain-of-thought reasoning — thinking content is not shown in the playground
                    </span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={extendedThinking}
                    onClick={() => {
                      if (!isStreaming) setExtendedThinking((v) => !v);
                    }}
                    disabled={isStreaming}
                    className={cn(
                      "relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors disabled:opacity-50",
                      extendedThinking
                        ? "bg-foreground"
                        : "bg-muted-foreground/30",
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block size-4 rounded-full bg-background shadow transition-transform",
                        extendedThinking
                          ? "translate-x-4"
                          : "translate-x-0",
                      )}
                    />
                  </button>
                </div>

                {extendedThinking && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium text-foreground">
                      Thinking budget (tokens)
                    </label>
                    <Input
                      type="number"
                      value={thinkingBudget}
                      onChange={(e) => setThinkingBudget(e.target.value)}
                      placeholder="5000"
                      min={1024}
                      max={32000}
                      step={256}
                      disabled={isStreaming}
                    />
                    <span className="text-[11px] text-muted-foreground">
                      1 024 – 32 000
                    </span>
                  </div>
                )}

                {/* Top K */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Top K
                  </label>
                  <Input
                    type="number"
                    value={topK}
                    onChange={(e) => setTopK(e.target.value)}
                    placeholder="default"
                    min={1}
                    max={2048}
                    step={1}
                    disabled={isStreaming}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    1 – 2 048
                  </span>
                </div>

                {/* Service Tier */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Service tier
                  </label>
                  <Select
                    value={serviceTier === "" ? "__default__" : serviceTier}
                    onValueChange={(v) =>
                      setServiceTier(v === "__default__" ? "" : v)
                    }
                    disabled={isStreaming}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__default__">Default</SelectItem>
                      <SelectItem value="on-demand">On-demand</SelectItem>
                      <SelectItem value="dedicated">Dedicated</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Reliability (retry + timeout work in both modes; fallback is chat-only) ── */}
        <div className="border-t border-border/50 pt-3">
          <button
            type="button"
            onClick={() => setShowReliability((v) => !v)}
            className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="size-3.5 text-muted-foreground" />
              Reliability
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 text-muted-foreground transition-transform duration-200",
                showReliability && "rotate-180",
              )}
            />
          </button>

          {showReliability && (
            <div className="mt-3 flex flex-col gap-3">
              {/* Retries */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-foreground">
                  Max retries
                </label>
                <Input
                  type="number"
                  value={retries}
                  onChange={(e) => setRetries(e.target.value)}
                  placeholder="1"
                  min={1}
                  max={5}
                  step={1}
                  disabled={isStreaming}
                />
                <span className="text-[11px] text-muted-foreground">
                  1 – 5 retries per attempt
                </span>
              </div>

              {/* Timeouts */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Total timeout (s)
                  </label>
                  <Input
                    type="number"
                    value={totalTimeoutSec}
                    onChange={(e) => setTotalTimeoutSec(e.target.value)}
                    placeholder="300"
                    min={1}
                    max={600}
                    step={1}
                    disabled={isStreaming}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Per-attempt (s)
                  </label>
                  <Input
                    type="number"
                    value={perAttemptTimeoutSec}
                    onChange={(e) =>
                      setPerAttemptTimeoutSec(e.target.value)
                    }
                    placeholder="150"
                    min={1}
                    max={600}
                    step={1}
                    disabled={isStreaming}
                  />
                </div>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Defaults: 300 s total · 150 s per-attempt (if fallback
                active)
              </span>

              {/* Fallback targets — chat-only (no other provider has a Responses API).
                  When the API Mode toggle is hidden (Compare, which always sends
                  Chat Completions), treat the mode as chat so the editor stays
                  available even if a loaded template was saved in Responses mode. */}
              {(!isResponsesMode || !showApiMode) && <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-foreground">
                  Fallback targets
                </label>
                {fallbackTargets.length === 0 && (
                  <p className="text-[11px] text-muted-foreground">
                    No fallbacks — requests fail immediately on error.
                  </p>
                )}
                {fallbackTargets.map((target, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <Select
                      value={target.provider}
                      onValueChange={(v) => {
                        const provider = v as ProviderId;
                        const firstModel = fallbackModelsByProvider[provider][0]?.id ?? "";
                        setFallbackTargets((prev) =>
                          prev.map((t, j) =>
                            j === i ? { provider, model: firstModel } : t,
                          ),
                        );
                      }}
                      disabled={isStreaming}
                    >
                      <SelectTrigger className="w-[108px] shrink-0 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI</SelectItem>
                        <SelectItem value="anthropic">Anthropic</SelectItem>
                      </SelectContent>
                    </Select>
                    <Select
                      value={target.model}
                      onValueChange={(v) =>
                        setFallbackTargets((prev) =>
                          prev.map((t, j) =>
                            j === i ? { ...t, model: v } : t,
                          ),
                        )
                      }
                      disabled={isStreaming}
                    >
                      <SelectTrigger className="min-w-0 flex-1 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {fallbackModelsByProvider[target.provider].map((m) => (
                          <SelectItem key={m.id} value={m.id} className="text-xs">
                            {m.id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <button
                      type="button"
                      onClick={() =>
                        setFallbackTargets((prev) =>
                          prev.filter((_, j) => j !== i),
                        )
                      }
                      disabled={isStreaming}
                      className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
                {fallbackTargets.length < 5 && (
                  <button
                    type="button"
                    onClick={() =>
                      setFallbackTargets((prev) => [
                        ...prev,
                        { provider: "openai", model: fallbackModelsByProvider.openai[0]?.id ?? "" },
                      ])
                    }
                    disabled={isStreaming}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
                  >
                    <Plus className="size-3" />
                    Add fallback target
                  </button>
                )}
              </div>}
            </div>
          )}
        </div>

        {/* ── Metadata ── */}
        <div className="border-t border-border/50 pt-3">
          <button
            type="button"
            onClick={() => setShowMetadata((v) => !v)}
            className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between rounded-md px-2 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/60"
          >
            <span className="flex items-center gap-2">
              <Tag className="size-3.5 text-muted-foreground" />
              Metadata
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 text-muted-foreground transition-transform duration-200",
                showMetadata && "rotate-180",
              )}
            />
          </button>

          {showMetadata && (
            <div className="mt-3 flex flex-col gap-2">
              <p className="text-[11px] text-muted-foreground">
                String tags stored on the request log. Up to 16 key/value pairs.
              </p>
              {metadataTags.map((tag, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <Input
                    value={tag.key}
                    onChange={(e) =>
                      setMetadataTags((prev) =>
                        prev.map((t, j) => j === i ? { ...t, key: e.target.value } : t),
                      )
                    }
                    placeholder="key"
                    className="h-7 min-w-0 flex-1 text-xs"
                    disabled={isStreaming}
                  />
                  <Input
                    value={tag.value}
                    onChange={(e) =>
                      setMetadataTags((prev) =>
                        prev.map((t, j) => j === i ? { ...t, value: e.target.value } : t),
                      )
                    }
                    placeholder="value"
                    className="h-7 min-w-0 flex-1 text-xs"
                    disabled={isStreaming}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setMetadataTags((prev) => prev.filter((_, j) => j !== i))
                    }
                    disabled={isStreaming}
                    className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground disabled:opacity-50"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
              {metadataTags.length < 16 && (
                <button
                  type="button"
                  onClick={() =>
                    setMetadataTags((prev) => [...prev, { key: "", value: "" }])
                  }
                  disabled={isStreaming}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
                >
                  <Plus className="size-3" />
                  Add tag
                </button>
              )}
            </div>
          )}
        </div>

      </CardContent>
    </Card>
  );
}
