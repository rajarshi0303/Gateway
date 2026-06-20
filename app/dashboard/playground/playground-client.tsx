"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Code2,
  Eye,
  FileText,
  Lightbulb,
  Send,
  Sparkles,
  Square,
  Trash2,
  Wrench,
} from "lucide-react";
import { toast } from "sonner";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ModelCombobox } from "@/components/model-combobox";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { GATEWAY_HEADERS } from "@/lib/playground-gateway";
import { AUTO_MODEL, ROUTING_GOALS } from "./models";
import type { PlaygroundModelGroup, RoutingGoal } from "./models";
import {
  buildUserContent,
  contentImages,
  contentText,
  EXAMPLE_PROMPTS,
  modelProvider,
  readError,
  toApiMessages,
  validateJsonField,
} from "./playground-helpers";
import { buildPlaygroundRequest } from "./playground-request";
import { consumePlaygroundStream } from "./playground-stream";
import { useImageAttachments } from "./use-image-attachments";
import { usePlaygroundSettings } from "./use-playground-settings";
import { PlaygroundSettingsPanel } from "./playground-settings-panel";
import { PlaygroundCode, buildCodeProps } from "./playground-code";
import { RequestInspect, ResponseInspect } from "./playground-inspect";
import { UsageBadges } from "./components/usage-badges";
import { ToolCallList } from "./components/tool-call-list";
import {
  ImageButtons,
  ImageUrlRow,
  StagedThumbnails,
} from "./components/image-attachment-bar";
import { InspectTabs, type InspectTab } from "./components/inspect-tabs";
import { PlaygroundContextBar } from "./components/playground-context-bar";
import { CopyMessageButton } from "./components/copy-message-button";
import { MarkdownContent } from "./components/markdown-content";
import type { PromptTemplate } from "./template-state";
import type {
  Message,
  PlaygroundNonStreamResponse,
  RoutingInfo,
  ToolCallItem,
  Usage,
} from "./types";

// ── Sub-component: tool result inputs ────────────────────────────────────────

function ToolResultInputs({
  toolCalls,
  onSubmit,
  disabled,
}: {
  toolCalls: ToolCallItem[];
  onSubmit: (results: { id: string; name: string; content: string }[]) => void;
  disabled: boolean;
}) {
  const [results, setResults] = useState<Record<string, string>>(
    () => Object.fromEntries(toolCalls.map((tc) => [tc.id, ""])),
  );

  const validations = Object.fromEntries(
    toolCalls.map((tc) => [tc.id, validateJsonField(results[tc.id] ?? "")]),
  );
  const hasInvalidJson = Object.values(validations).some((v) => v === "invalid");

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border bg-muted/20 p-3">
      <p className="text-xs font-medium text-muted-foreground">
        Provide tool results to continue the conversation:
      </p>
      {toolCalls.map((tc) => {
        const validation = validations[tc.id];
        return (
          <div key={tc.id} className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label className="font-mono text-xs font-semibold text-foreground">
                {tc.name}()
                <span className="ml-1 font-normal text-muted-foreground">
                  — {tc.id.length > 12 ? `${tc.id.slice(0, 12)}…` : tc.id}
                </span>
              </label>
              {validation === "valid" && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">✓ Valid JSON</span>
              )}
              {validation === "invalid" && (
                <span className="text-[10px] text-destructive">✗ Invalid JSON</span>
              )}
            </div>
            <Textarea
              value={results[tc.id] ?? ""}
              onChange={(e) => setResults((prev) => ({ ...prev, [tc.id]: e.target.value }))}
              placeholder='{"result": "value"}'
              className={cn(
                "min-h-16 font-mono text-xs transition-colors",
                validation === "invalid" && "border-destructive focus-visible:ring-destructive/30",
                validation === "valid" && "border-emerald-500/50",
              )}
              disabled={disabled}
            />
            {validation === "invalid" && (
              <p className="text-[10px] text-destructive">
                Fix the JSON syntax or use plain text (e.g. a status string).
              </p>
            )}
          </div>
        );
      })}
      <Button
        size="sm"
        className="self-end"
        disabled={disabled || hasInvalidJson}
        title={hasInvalidJson ? "Fix invalid JSON before submitting" : undefined}
        onClick={() =>
          onSubmit(
            toolCalls.map((tc) => ({
              id: tc.id,
              name: tc.name,
              content: results[tc.id] ?? "",
            })),
          )
        }
      >
        <Send className="size-3.5" />
        Submit results
      </Button>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function PlaygroundClient({
  gatewayUrl,
  initialTemplates,
}: {
  gatewayUrl: string;
  initialTemplates: PromptTemplate[];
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
      // Non-fatal — model selector stays empty; user sees "no models" notice.
    } finally {
      setModelsLoading(false);
    }
  }, []);

  useEffect(() => { void fetchModels(); }, [fetchModels]);
  // ── Conversation state ──────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);

  // ── Image attachments (vision) ──────────────────────────────────────────────
  const {
    attachments,
    setAttachments,
    urlInput,
    setUrlInput,
    showUrlInput,
    setShowUrlInput,
    fileInputRef,
    addFiles,
    addUrlAttachment,
    removeAttachment,
    handlePaste,
    clearAttachments,
  } = useImageAttachments();

  // ── Inspector / code dialog ───────────────────────────────────────────────
  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectTab, setInspectTab] = useState<InspectTab>("request");
  const [lastRequestBody, setLastRequestBody] = useState<Record<string, unknown> | null>(null);
  const [lastResponseData, setLastResponseData] = useState<{
    content: string;
    toolCalls?: ToolCallItem[];
    usage: Usage;
    headers: Record<string, string>;
    routing?: RoutingInfo;
  } | null>(null);

  const [templates, setTemplates] = useState<PromptTemplate[]>(initialTemplates);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // ── Shared settings (model, params, tools, reliability, templates, …) ───────
  const settings = usePlaygroundSettings({
    modelGroups,
    initialTemplates,
    onApiModeChangeToResponses: clearAttachments,
  });
  const {
    model,
    apiMode,
    isResponsesMode,
    streamMode,
    currentSettings,
    selectedTemplateId,
    setSelectedTemplateId,
    setModel,
    routingGoal,
    setRoutingGoal,
    routingTask,
    setRoutingTask,
    setExtendedThinking,
    setThinkingBudget,
    setTopK,
    setServiceTier,
    setShowProviderOptions,
  } = settings;

  // Images are supported in Chat Completions mode (same as Compare). The gateway
  // rejects images on text-only models with a clear error — attach UI stays
  // visible so users can stage images before picking a model.
  const visionEnabled = !isResponsesMode;

  // Auto-scroll to bottom whenever the transcript grows.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ── Core send function ────────────────────────────────────────────────────
  // Takes fully-prepared history (the empty assistant placeholder is added by callers).
  async function doSend(history: Message[]) {
    setIsStreaming(true);
    setError(null);
    setUsage(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const built = buildPlaygroundRequest(currentSettings, toApiMessages(history), {
        model,
        apiMode,
      });
      if ("error" in built) {
        setMessages(history); // remove the empty assistant placeholder
        setError(built.error);
        toast.error(built.error);
        return;
      }
      setLastRequestBody(built.body);
      setLastResponseData(null);

      const res = await fetch(built.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(built.body),
      });

      if (!res.ok) {
        const message = await readError(res);
        setMessages(history); // remove empty assistant placeholder
        setError(message);
        toast.error(message);
        return;
      }

      // Capture gateway observability headers.
      const capturedHeaders: Record<string, string> = {};
      for (const name of GATEWAY_HEADERS) {
        const val = res.headers.get(name);
        if (val !== null) capturedHeaders[name] = val;
      }

      // ── Non-streaming path ─────────────────────────────────────────────────
      if (!streamMode) {
        const data = (await res.json()) as PlaygroundNonStreamResponse;
        const assistantMsg: Message =
          data.toolCalls && data.toolCalls.length > 0
            ? { role: "assistant", content: data.content, toolCalls: data.toolCalls }
            : { role: "assistant", content: data.content };
        setMessages([...history, assistantMsg]);
        setUsage(data.usage);
        setLastResponseData({
          content: data.content,
          ...(data.toolCalls && data.toolCalls.length > 0 && { toolCalls: data.toolCalls }),
          usage: data.usage,
          headers: capturedHeaders,
          ...(data.routing && { routing: data.routing }),
        });
        return;
      }

      // ── Streaming path ─────────────────────────────────────────────────────
      let streamedContent = "";
      let streamedToolCalls: ToolCallItem[] | undefined;

      await consumePlaygroundStream(res, {
        onDelta: (delta) => {
          streamedContent += delta;
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.role === "assistant") {
              updated[updated.length - 1] = { ...last, content: last.content + delta };
            }
            return updated;
          });
        },
        onToolCalls: (calls) => {
          streamedToolCalls = calls;
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.role === "assistant") {
              updated[updated.length - 1] = {
                role: "assistant",
                content: last.content,
                toolCalls: streamedToolCalls,
              };
            }
            return updated;
          });
        },
        onUsage: (u) => {
          const newUsage: Usage = {
            promptTokens: u.promptTokens,
            completionTokens: u.completionTokens,
            ...(u.cachedTokens !== undefined ? { cachedTokens: u.cachedTokens } : {}),
            ...(u.reasoningTokens !== undefined ? { reasoningTokens: u.reasoningTokens } : {}),
            ...(u.costUsd !== undefined ? { costUsd: u.costUsd } : {}),
          };
          setUsage(newUsage);
          setLastResponseData({
            content: streamedContent,
            ...(streamedToolCalls && { toolCalls: streamedToolCalls }),
            usage: newUsage,
            headers: capturedHeaders,
            ...(u.routing && { routing: u.routing }),
          });
        },
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        if (!streamMode) {
          setMessages(history);
        }
        return;
      }
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.content === "" && !last.toolCalls) {
          return prev.slice(0, -1);
        }
        return prev;
      });
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
      toast.error(message);
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  async function handleSend() {
    const trimmed = input.trim();
    const staged = visionEnabled ? attachments : [];
    if (isStreaming || (trimmed.length === 0 && staged.length === 0)) return;

    const userMsg: Message = { role: "user", content: buildUserContent(trimmed, staged) };
    const history: Message[] = [...messages, userMsg];

    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setAttachments([]);

    await doSend(history);
  }

  function submitToolResults(results: { id: string; name: string; content: string }[]) {
    if (isStreaming) return;
    const toolMessages: Message[] = results.map((r) => ({
      role: "tool" as const,
      tool_call_id: r.id,
      content: r.content,
      toolName: r.name,
    }));
    const newHistory = [...messages, ...toolMessages];
    setMessages([...newHistory, { role: "assistant", content: "" }]);
    void doSend(newHistory);
  }

  function handleStop() {
    abortRef.current?.abort();
  }

  function handleClear() {
    if (isStreaming) return;
    setMessages([]);
    setUsage(null);
    setError(null);
    setLastRequestBody(null);
    setLastResponseData(null);
  }

  // Full message history for the code panel (includes tool calls and results),
  // plus the in-progress draft (current input + staged images) so the snippet
  // previews the next request live, before it's sent.
  const draftText = input.trim();
  const draftStaged = visionEnabled ? attachments : [];
  const draftMessage: Message | null =
    draftText.length > 0 || draftStaged.length > 0
      ? { role: "user", content: buildUserContent(draftText, draftStaged) }
      : null;
  const codeMessages = draftMessage ? [...messages, draftMessage] : messages;

  // Last assistant message with tool calls (for showing result inputs).
  const lastMsg = messages[messages.length - 1];
  const pendingToolCalls =
    lastMsg?.role === "assistant" && lastMsg.toolCalls?.length ? lastMsg.toolCalls : null;

  return (
    <div className="flex flex-col gap-0">
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_420px] 2xl:grid-cols-[minmax(0,1fr)_460px]">
        {/* ── Conversation panel ── */}
        <Card className="flex min-h-[calc(100vh-240px)] flex-col overflow-hidden border-border/60 bg-background/95 shadow-md shadow-black/[0.03] backdrop-blur-sm dark:shadow-black/20">
          <CardHeader className="flex-none space-y-0 border-b border-border/60 bg-linear-to-r from-brand-subtle/40 via-brand-subtle/10 to-transparent px-3 py-2 sm:px-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <CardTitle className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-foreground">
                <div className="flex size-6 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle shadow-sm">
                  <Sparkles className="size-3 text-brand-strong" />
                </div>
                <span className="hidden sm:inline">Conversation</span>
              </CardTitle>

              <div className="hidden h-4 w-px shrink-0 bg-border/60 sm:block" />

              <PlaygroundContextBar
                variant="inline"
                model={model}
                apiMode={apiMode}
                streamMode={streamMode}
                messageCount={messages.length}
                isStreaming={isStreaming}
              />

              <div className="flex shrink-0 items-center gap-0.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setInspectTab("request"); setInspectOpen(true); }}
                  className={cn(
                    "h-7 gap-1 rounded-md px-2 text-xs transition-all sm:gap-1.5 sm:px-2.5",
                    inspectOpen && inspectTab !== "code"
                      ? "bg-brand-subtle text-brand-strong"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Eye className="size-3.5" />
                  <span className="hidden sm:inline">Inspect</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => { setInspectTab("code"); setInspectOpen(true); }}
                  className={cn(
                    "h-7 gap-1 rounded-md px-2 text-xs transition-all sm:gap-1.5 sm:px-2.5",
                    inspectOpen && inspectTab === "code"
                      ? "bg-brand-subtle text-brand-strong"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Code2 className="size-3.5" />
                  <span className="hidden sm:inline">Code</span>
                </Button>
                {messages.length > 0 && !isStreaming && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClear}
                    className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground sm:gap-1.5 sm:px-2.5"
                  >
                    <Trash2 className="size-3.5" />
                    <span className="hidden sm:inline">Clear</span>
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4 overflow-hidden p-4 pt-3">
            {/* ── Transcript ── */}
            <div className="relative flex-1 overflow-hidden rounded-xl border border-border/50 bg-linear-to-b from-muted/25 via-muted/10 to-background shadow-inner">
              <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-8 bg-linear-to-b from-muted/30 to-transparent" />
              <div className="h-full overflow-y-auto p-4">
              {messages.length === 0 ? (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-8 px-4 py-12 text-center">
                  <div className="relative">
                    <div className="absolute -inset-6 rounded-full bg-brand/10 blur-2xl" />
                    <div className="relative flex size-20 items-center justify-center rounded-3xl border border-brand-border/80 bg-linear-to-br from-brand-subtle via-brand-subtle/60 to-background shadow-lg shadow-brand-border/30">
                      <Sparkles className="size-9 text-brand-strong" />
                      <div className="absolute inset-0 rounded-3xl bg-linear-to-br from-white/50 to-transparent dark:from-white/5" />
                    </div>
                  </div>
                  <div className="flex max-w-md flex-col gap-2">
                    <p className="text-lg font-semibold tracking-tight text-foreground">
                      Test your gateway in real time
                    </p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      Send any prompt through your configured providers. Inspect latency, token usage, routing decisions, and export production-ready client code.
                    </p>
                  </div>
                  <div className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                    {EXAMPLE_PROMPTS.map((ex, idx) => {
                      const icons = [BookOpen, Code2, FileText, Lightbulb];
                      const Icon = icons[idx % icons.length];
                      return (
                        <button
                          key={ex.label}
                          type="button"
                          onClick={() => setInput(ex.prompt)}
                          disabled={isStreaming}
                          className="group flex flex-col items-start gap-2.5 rounded-xl border border-border/70 bg-background/90 px-4 py-4 text-left shadow-sm backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-brand-border hover:bg-linear-to-br hover:from-brand-subtle/60 hover:to-brand-subtle/10 hover:shadow-md disabled:opacity-50"
                        >
                          <Icon className="size-4 text-muted-foreground/60 transition-colors group-hover:text-brand-strong" />
                          <div>
                            <span className="block text-sm font-medium text-foreground transition-colors group-hover:text-brand-strong">
                              {ex.label}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {ex.description}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {messages.map((msg, i) => {
                    const isLast = i === messages.length - 1;

                    // Tool result message
                    if (msg.role === "tool") {
                      return (
                        <div key={i} className="flex gap-2.5 justify-start">
                          <div className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-[10px]">
                            <Wrench className="size-3 text-muted-foreground" />
                          </div>
                          <div className="max-w-[80%] rounded-xl border border-border/50 bg-muted/30 px-3.5 py-2.5 text-xs">
                            <p className="mb-1 font-mono font-semibold text-foreground">
                              {msg.toolName ?? msg.tool_call_id} result
                            </p>
                            <pre className="wrap-break-word whitespace-pre-wrap font-sans text-muted-foreground">
                              {msg.content || "(empty)"}
                            </pre>
                          </div>
                        </div>
                      );
                    }

                    const textContent = contentText(msg.content);
                    const userImages = msg.role === "user" ? contentImages(msg.content) : [];

                    return (
                      <Fragment key={i}>
                        <div
                          className={cn(
                            "group/msg flex gap-2.5",
                            msg.role === "user" ? "justify-end" : "justify-start",
                          )}
                        >
                          {msg.role === "assistant" && (
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm">
                              <Sparkles className="size-3.5 text-brand-strong" />
                            </div>
                          )}
                          <div className="flex max-w-[82%] flex-col gap-1">
                            <div
                              className={cn(
                                "relative rounded-2xl px-4 py-3 text-sm shadow-sm",
                                msg.role === "user"
                                  ? "rounded-tr-md border border-brand-border/80 bg-linear-to-br from-brand-subtle to-brand-subtle/70 text-foreground"
                                  : "rounded-tl-md border border-border/60 bg-background/95 text-foreground ring-1 ring-border/30",
                              )}
                            >
                            {/* Text content */}
                            {textContent.length > 0 && (
                              msg.role === "assistant" ? (
                                isLast && isStreaming ? (
                                  <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed">
                                    {textContent}
                                    <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 animate-pulse rounded-full bg-brand-strong" />
                                  </pre>
                                ) : (
                                  <MarkdownContent content={textContent} />
                                )
                              ) : (
                                <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed">
                                  {textContent}
                                </pre>
                              )
                            )}
                            {/* Image attachments (user messages) */}
                            {userImages.length > 0 && (
                              <div className={cn("flex flex-wrap gap-2", textContent.length > 0 && "mt-2")}>
                                {userImages.map((src, ii) => (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    key={ii}
                                    src={src}
                                    alt="attachment"
                                    className="max-h-48 rounded-lg border border-border object-contain"
                                  />
                                ))}
                              </div>
                            )}
                            {/* Tool calls */}
                            {msg.role === "assistant" && msg.toolCalls && msg.toolCalls.length > 0 && (
                              <ToolCallList
                                calls={msg.toolCalls}
                                className={cn(msg.content.length > 0 && "mt-2")}
                              />
                            )}
                            {/* Streaming spinner when content and tool calls are both empty */}
                            {msg.role === "assistant" &&
                              msg.content.length === 0 &&
                              (!msg.toolCalls || msg.toolCalls.length === 0) && (
                                <div className="flex items-center gap-1.5 py-1.5">
                                  <span className="size-2 animate-bounce rounded-full bg-brand/70 [animation-delay:-0.3s]" />
                                  <span className="size-2 animate-bounce rounded-full bg-brand/70 [animation-delay:-0.15s]" />
                                  <span className="size-2 animate-bounce rounded-full bg-brand/70" />
                                </div>
                              )}
                            </div>
                            {textContent.length > 0 &&
                              !(isLast && msg.role === "assistant" && isStreaming) && (
                              <div
                                className={cn(
                                  "flex",
                                  msg.role === "user" ? "justify-end" : "justify-start",
                                )}
                              >
                                <CopyMessageButton text={textContent} />
                              </div>
                            )}
                          </div>
                          {msg.role === "user" && (
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted text-[10px] font-semibold text-muted-foreground shadow-sm">
                              You
                            </div>
                          )}
                        </div>

                        {/* Tool result inputs — shown below the last assistant message with tool calls */}
                        {isLast &&
                          msg.role === "assistant" &&
                          pendingToolCalls &&
                          !isStreaming && (
                            <ToolResultInputs
                              toolCalls={pendingToolCalls}
                              onSubmit={submitToolResults}
                              disabled={isStreaming}
                            />
                          )}
                      </Fragment>
                    );
                  })}
                  {/* Anchor for auto-scroll */}
                  <div ref={bottomRef} />
                </div>
              )}
              </div>
            </div>

            {/* ── Usage stats + logs link ── */}
            {usage && !isStreaming && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/50 bg-linear-to-r from-brand-subtle/30 via-background to-background px-4 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Last response
                  </span>
                  <UsageBadges usage={usage} />
                </div>
                <Link
                  href="/dashboard/request-logs"
                  className="inline-flex items-center gap-1 text-xs font-medium text-brand-strong transition-colors hover:text-brand-strong/80 hover:underline"
                >
                  View in Request Logs →
                </Link>
              </div>
            )}

            {/* ── Error ── */}
            {error && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}

            {/* ── Composer ── */}
            <div className="overflow-hidden rounded-xl border border-border/70 bg-background shadow-md shadow-black/[0.02] transition-all duration-200 focus-within:border-brand-border focus-within:shadow-lg focus-within:shadow-brand/5 focus-within:ring-2 focus-within:ring-brand/10 dark:shadow-black/15">
              <StagedThumbnails
                attachments={attachments}
                onRemove={removeAttachment}
                disabled={isStreaming}
                className="px-3 pt-3"
              />
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={(e) => {
                  if (visionEnabled) handlePaste(e);
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={
                  visionEnabled
                    ? "Message the gateway… (attach images with ⌘V or the buttons below)"
                    : "Message the gateway… (images unavailable in Responses API mode)"
                }
                className="min-h-[72px] resize-none border-0 bg-transparent px-4 pt-3.5 text-sm shadow-none focus-visible:ring-0"
                disabled={isStreaming}
              />
              {visionEnabled && showUrlInput && (
                <ImageUrlRow
                  urlInput={urlInput}
                  setUrlInput={setUrlInput}
                  onAdd={addUrlAttachment}
                  disabled={isStreaming}
                  className="px-3 pb-2"
                />
              )}
              <div className="flex items-center justify-between gap-2 border-t border-border/40 bg-muted/15 px-3 py-2">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  {visionEnabled && (
                    <ImageButtons
                      fileInputRef={fileInputRef}
                      onFiles={addFiles}
                      onToggleUrl={() => setShowUrlInput((v) => !v)}
                      disabled={isStreaming}
                    />
                  )}
                  <span className="hidden text-[11px] text-muted-foreground sm:inline">
                    ⌘↵ / Ctrl+↵ to send
                  </span>
                </div>
                {isStreaming ? (
                  <Button variant="outline" size="sm" onClick={handleStop} className="h-8 gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/5">
                    <Square className="size-3.5" />
                    Stop
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleSend}
                    disabled={
                      input.trim().length === 0 &&
                      (!visionEnabled || attachments.length === 0)
                    }
                    className="h-8 gap-1.5 bg-brand-strong text-white shadow-sm shadow-brand/20 hover:bg-brand-strong/90 dark:text-brand-foreground"
                  >
                    <Send className="size-3.5" />
                    Send
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Settings panel ── */}
        <PlaygroundSettingsPanel
          controller={settings}
          templatesProps={{
            templates,
            setTemplates,
            selectedId: selectedTemplateId,
            onSelect: setSelectedTemplateId,
          }}
          disabled={isStreaming}
          anthropicOptionsVisible={modelProvider(model) === "anthropic"}
          modelGroups={modelGroups}
          modelSelector={
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Model
              </label>
              <ModelCombobox
                value={model}
                onValueChange={(newModel) => {
                  setModel(newModel);
                  if (modelProvider(newModel) !== "anthropic") {
                    setExtendedThinking(false);
                    setThinkingBudget("5000");
                    setTopK("");
                    setServiceTier("");
                    setShowProviderOptions(false);
                  }
                }}
                modelGroups={modelGroups}
                modelsLoading={modelsLoading}
                isResponsesMode={isResponsesMode}
              />

              {/* Routing controls — shown only for the "auto" pseudo-model in
                  Chat mode (matches the dropdown, which hides "auto" in Responses). */}
              {model === "auto" && !isResponsesMode && (
                <div className="mt-1.5 flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Routing Goal
                    </label>
                    <Select value={routingGoal} onValueChange={(v) => setRoutingGoal(v as RoutingGoal)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROUTING_GOALS.map((g) => (
                          <SelectItem key={g} value={g}>
                            {g}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Task <span className="normal-case text-muted-foreground/70">(optional)</span>
                    </label>
                    <Input
                      value={routingTask}
                      onChange={(e) => setRoutingTask(e.target.value)}
                      maxLength={200}
                      placeholder="e.g. code_generation"
                    />
                  </div>
                </div>
              )}
            </div>
          }
        />
      </div>

      {/* ── Inspect / Code dialog ── */}
      <Dialog open={inspectOpen} onOpenChange={setInspectOpen}>
        <DialogContent className="gap-4 sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Eye className="size-4 text-brand-strong" />
              Inspector
            </DialogTitle>
          </DialogHeader>
          <InspectTabs active={inspectTab} onChange={setInspectTab} />
          <div className="max-h-[70vh] overflow-auto">
            {inspectTab === "request" && <RequestInspect body={lastRequestBody} />}
            {inspectTab === "response" && <ResponseInspect data={lastResponseData} />}
            {inspectTab === "code" && (
              <PlaygroundCode
                headless
                {...buildCodeProps(currentSettings, { model, gatewayUrl, messages: codeMessages })}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
