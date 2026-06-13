"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Code2,
  Eye,
  Link2 as LinkIcon,
  Paperclip,
  Send,
  Sparkles,
  Square,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatCostUsd } from "@/lib/utils";
import { GATEWAY_HEADERS } from "@/lib/playground-gateway";
import { PLAYGROUND_MODEL_GROUPS, modelSupportsVision } from "./models";
import {
  ALLOWED_IMAGE_TYPES,
  buildProviderOptions,
  buildUserContent,
  contentImages,
  contentText,
  EXAMPLE_PROMPTS,
  fileToDataUrl,
  formatArguments,
  MAX_ATTACHMENTS,
  MAX_IMAGE_BYTES,
  modelProvider,
  readError,
  sanitizeToolChoice,
  toApiMessages,
  validateJsonField,
} from "./playground-helpers";
import { buildPlaygroundRequest } from "./playground-request";
import { consumePlaygroundStream } from "./playground-stream";
import { usePlaygroundSettings } from "./use-playground-settings";
import { PlaygroundSettingsPanel } from "./playground-settings-panel";
import { parseRateLimit } from "./rate-limit";
import { PlaygroundCode } from "./playground-code";
import type { PromptTemplate } from "./template-state";
import type {
  Attachment,
  Message,
  PlaygroundNonStreamResponse,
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
  // ── Conversation state ──────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);

  // ── Image attachments (vision) ──────────────────────────────────────────────
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentIdRef = useRef(0);

  // ── Inspector / code side panel ───────────────────────────────────────────
  const [sidePanel, setSidePanel] = useState<"request" | "response" | "code" | null>(null);
  const [lastRequestBody, setLastRequestBody] = useState<Record<string, unknown> | null>(null);
  const [lastResponseData, setLastResponseData] = useState<{
    content: string;
    toolCalls?: ToolCallItem[];
    usage: Usage;
    headers: Record<string, string>;
  } | null>(null);

  const [templates, setTemplates] = useState<PromptTemplate[]>(initialTemplates);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Drop staged image attachments — called from the model/mode handlers when
  // image support is no longer available (avoids setState-in-effect).
  function clearAttachments() {
    setAttachments([]);
    setShowUrlInput(false);
  }

  // ── Shared settings (model, params, tools, reliability, templates, …) ───────
  const settings = usePlaygroundSettings({
    initialTemplates,
    onApiModeChangeToResponses: clearAttachments,
  });
  const {
    model,
    apiMode,
    isResponsesMode,
    streamMode,
    system,
    temperature,
    maxTokens,
    topP,
    retries,
    totalTimeoutSec,
    perAttemptTimeoutSec,
    fallbackTargets,
    responseFormatMode,
    jsonSchemaName,
    jsonSchemaText,
    tools,
    toolChoice,
    extendedThinking,
    thinkingBudget,
    topK,
    serviceTier,
    metadataTags,
    currentSettings,
    selectedTemplateId,
    setSelectedTemplateId,
    setModel,
    setExtendedThinking,
    setThinkingBudget,
    setTopK,
    setServiceTier,
    setShowProviderOptions,
  } = settings;

  // Images are supported only for vision-capable models in Chat mode (the
  // Responses route uses a different input shape and is out of scope).
  const visionEnabled = !isResponsesMode && modelSupportsVision(model);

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

  // Read, validate, and stage image files as base64 data URLs.
  async function addFiles(files: FileList | File[]) {
    const accepted: Attachment[] = [];
    for (const file of Array.from(files)) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        toast.error(`Unsupported file: ${file.name || file.type}. Use PNG, JPEG, WebP, or GIF.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name} is too large (max 10MB).`);
        continue;
      }
      try {
        const url = await fileToDataUrl(file);
        accepted.push({ id: String(attachmentIdRef.current++), url, name: file.name, kind: "file" });
      } catch {
        toast.error(`Failed to read ${file.name}.`);
      }
    }
    if (accepted.length === 0) return;
    setAttachments((prev) => {
      const room = MAX_ATTACHMENTS - prev.length;
      if (room <= 0) {
        toast.error(`You can attach at most ${MAX_ATTACHMENTS} images.`);
        return prev;
      }
      if (accepted.length > room) {
        toast.error(`Only ${room} more image${room === 1 ? "" : "s"} can be attached.`);
      }
      return [...prev, ...accepted.slice(0, room)];
    });
  }

  function addUrlAttachment() {
    const url = urlInput.trim();
    if (!/^https?:\/\//i.test(url)) {
      toast.error("Enter a valid http(s) image URL.");
      return;
    }
    setAttachments((prev) => {
      if (prev.length >= MAX_ATTACHMENTS) {
        toast.error(`You can attach at most ${MAX_ATTACHMENTS} images.`);
        return prev;
      }
      return [...prev, { id: String(attachmentIdRef.current++), url, kind: "url" }];
    });
    setUrlInput("");
    setShowUrlInput(false);
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  function handlePaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    if (!visionEnabled) return;
    const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith("image/"));
    if (files.length > 0) {
      e.preventDefault();
      void addFiles(files);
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
    <div className="flex flex-col gap-6">
      <div className={cn("grid items-start gap-6", sidePanel ? "lg:grid-cols-[2fr_3fr_2fr]" : "lg:grid-cols-[2fr_5fr]")}>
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
          modelSelector={
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Model
              </label>
              <Select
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
                  // Drop staged images when switching to a non-vision model.
                  if (!modelSupportsVision(newModel)) clearAttachments();
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLAYGROUND_MODEL_GROUPS
                    .filter((group) => !isResponsesMode || group.key === "openai")
                    .map((group) => (
                      <SelectGroup key={group.key}>
                        <SelectLabel>{group.provider}</SelectLabel>
                        {group.models.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                </SelectContent>
              </Select>
            </div>
          }
        />

        {/* ── Conversation panel ── */}
        <Card className="flex min-h-[600px] flex-col">
          <CardHeader className="flex-none">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="size-4 text-brand-strong" />
                Conversation
              </CardTitle>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSidePanel((v) => (v === "request" || v === "response") ? null : "request")}
                  className={cn(
                    "h-7 gap-1.5 text-xs",
                    (sidePanel === "request" || sidePanel === "response")
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Eye className="size-3.5" />
                  Inspect
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSidePanel((v) => v === "code" ? null : "code")}
                  className={cn(
                    "h-7 gap-1.5 text-xs",
                    sidePanel === "code"
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Code2 className="size-3.5" />
                  Code
                </Button>
                {messages.length > 0 && !isStreaming && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleClear}
                    className="h-7 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Trash2 className="size-3.5" />
                    Clear
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4 overflow-hidden">
            {/* ── Transcript ── */}
            <div className="flex-1 overflow-y-auto rounded-lg border border-border/50 bg-muted/20 p-4">
              {messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-6 px-4 py-10 text-center">
                  <div className="flex size-14 items-center justify-center rounded-2xl border border-brand-border bg-brand-subtle text-brand-strong shadow-sm">
                    <Sparkles className="size-6" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <p className="text-base font-semibold text-foreground">
                      Start a conversation
                    </p>
                    <p className="mx-auto max-w-xs text-sm text-muted-foreground">
                      Send a prompt through the gateway, or pick an example below to get going.
                    </p>
                  </div>
                  <div className="grid w-full max-w-md grid-cols-1 gap-2 sm:grid-cols-2">
                    {EXAMPLE_PROMPTS.map((ex) => (
                      <button
                        key={ex.label}
                        type="button"
                        onClick={() => setInput(ex.prompt)}
                        disabled={isStreaming}
                        className="group flex flex-col items-start gap-0.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-left transition-colors hover:border-brand-border hover:bg-brand-subtle/50 disabled:opacity-50"
                      >
                        <span className="text-sm font-medium text-foreground group-hover:text-brand-strong">
                          {ex.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {ex.description}
                        </span>
                      </button>
                    ))}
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
                            "flex gap-2.5",
                            msg.role === "user" ? "justify-end" : "justify-start",
                          )}
                        >
                          {msg.role === "assistant" && (
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-subtle text-brand-strong">
                              <Sparkles className="size-3.5" />
                            </div>
                          )}
                          <div
                            className={cn(
                              "max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                              msg.role === "user"
                                ? "rounded-tr-sm border border-brand-border bg-brand-subtle text-foreground"
                                : "rounded-tl-sm border border-border bg-background text-foreground",
                            )}
                          >
                            {/* Text content */}
                            {textContent.length > 0 && (
                              <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed">
                                {textContent}
                                {isLast && msg.role === "assistant" && isStreaming && (
                                  <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 animate-pulse rounded-full bg-brand-strong" />
                                )}
                              </pre>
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
                              <div className={cn("flex flex-col gap-2", msg.content.length > 0 && "mt-2")}>
                                {msg.toolCalls.map((tc, tci) => (
                                  <div
                                    key={tci}
                                    className="rounded border border-border/70 bg-muted/40 p-2.5 font-mono text-xs"
                                  >
                                    <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-foreground">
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
                            {/* Streaming spinner when content and tool calls are both empty */}
                            {msg.role === "assistant" &&
                              msg.content.length === 0 &&
                              (!msg.toolCalls || msg.toolCalls.length === 0) && (
                                <div className="flex items-center gap-1 py-1">
                                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:-0.3s]" />
                                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:-0.15s]" />
                                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60" />
                                </div>
                              )}
                          </div>
                          {msg.role === "user" && (
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-[10px] font-semibold text-muted-foreground">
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

            {/* ── Usage stats + logs link ── */}
            {usage && !isStreaming && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="inline-flex items-center rounded-full border border-border bg-muted/40 px-2 py-0.5 font-medium text-muted-foreground">
                    {usage.promptTokens.toLocaleString()} in
                    {usage.cachedTokens ? ` · ${usage.cachedTokens.toLocaleString()} cached` : ""}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-border bg-muted/40 px-2 py-0.5 font-medium text-muted-foreground">
                    {usage.completionTokens.toLocaleString()} out
                    {usage.reasoningTokens ? ` · ${usage.reasoningTokens.toLocaleString()} reasoning` : ""}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-border bg-muted/40 px-2 py-0.5 font-medium text-muted-foreground">
                    {(usage.promptTokens + usage.completionTokens).toLocaleString()} total
                  </span>
                  {usage.costUsd !== undefined && (
                    <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-subtle px-2 py-0.5 font-semibold text-brand-strong">
                      {formatCostUsd(usage.costUsd)}
                    </span>
                  )}
                </div>
                <Link
                  href="/dashboard/request-logs"
                  className="text-xs font-medium text-brand-strong hover:underline"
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

            {/* ── Input area ── */}
            <div className="rounded-xl border border-border bg-background shadow-sm transition-colors focus-within:border-brand-border focus-within:ring-2 focus-within:ring-brand/20">
              {/* Staged image attachments */}
              {attachments.length > 0 && (
                <div className="flex flex-wrap gap-2 px-3 pt-3">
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
                        className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm hover:text-foreground"
                        aria-label="Remove attachment"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="Type a message…"
                className="min-h-20 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                disabled={isStreaming}
              />
              {/* Image URL input */}
              {visionEnabled && showUrlInput && (
                <div className="flex items-center gap-2 px-3 pb-2">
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
                  />
                  <Button size="sm" variant="outline" onClick={addUrlAttachment}>
                    Add
                  </Button>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
                <div className="flex items-center gap-1.5">
                  {visionEnabled && (
                    <>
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
                        disabled={isStreaming}
                        aria-label="Attach image"
                      >
                        <Paperclip className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        onClick={() => setShowUrlInput((v) => !v)}
                        disabled={isStreaming}
                        aria-label="Add image URL"
                      >
                        <LinkIcon className="size-3.5" />
                      </Button>
                    </>
                  )}
                  <span className="text-[11px] text-muted-foreground">
                    ⌘↵ / Ctrl+↵ to send
                  </span>
                </div>
                {isStreaming ? (
                  <Button variant="outline" size="sm" onClick={handleStop}>
                    <Square className="size-3.5" />
                    Stop
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={handleSend}
                    disabled={input.trim().length === 0 && attachments.length === 0}
                  >
                    <Send className="size-3.5" />
                    Send
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ── Side panel (Inspector + Code) ── */}
        {sidePanel && (
          <Card className="lg:sticky lg:top-6 h-fit gap-0 overflow-hidden py-0">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex rounded-lg bg-muted p-0.5 text-xs">
                {(["request", "response", "code"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setSidePanel(tab)}
                    className={cn(
                      "rounded-md px-2.5 py-1 font-medium capitalize transition-all",
                      sidePanel === tab
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setSidePanel(null)}
                className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4">
              {sidePanel === "request" && (
                lastRequestBody !== null ? (
                  <pre className="max-h-[70vh] overflow-auto rounded-lg bg-muted/50 p-3 font-mono text-xs leading-relaxed">
                    {JSON.stringify(lastRequestBody, null, 2)}
                  </pre>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <Eye className="size-8 text-muted-foreground/30" />
                    <p className="text-sm text-muted-foreground">Send a message to see the request payload.</p>
                  </div>
                )
              )}

              {sidePanel === "response" && (
                lastResponseData !== null ? (
                  <div className="flex flex-col gap-3">
                  {(() => {
                    const rl = parseRateLimit(lastResponseData.headers);
                    if (!rl || (rl.windows.length === 0 && rl.retryAfterSeconds === undefined)) return null;
                    return (
                      <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3">
                        <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          Rate limits · {rl.provider === "openai" ? "OpenAI" : "Anthropic"}
                        </p>
                        {rl.retryAfterSeconds !== undefined && (
                          <div className="rounded-md border border-destructive/30 bg-destructive/5 px-2.5 py-1.5 text-xs font-medium text-destructive">
                            Rate limited — retry after {rl.retryAfterSeconds}s
                          </div>
                        )}
                        {rl.windows.map((w) => {
                          const pct = w.limit > 0 ? Math.max(0, Math.min(100, (w.remaining / w.limit) * 100)) : 0;
                          const low = pct < 10;
                          return (
                            <div key={w.label} className="flex flex-col gap-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground">{w.label}</span>
                                <span className="font-mono text-foreground">
                                  {w.remaining.toLocaleString()} / {w.limit.toLocaleString()}
                                  {w.resetLabel ? (
                                    <span className="ml-1.5 text-muted-foreground">· resets {w.resetLabel}</span>
                                  ) : null}
                                </span>
                              </div>
                              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                                <div
                                  className={cn("h-full rounded-full", low ? "bg-destructive" : "bg-brand")}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                  <pre className="max-h-[70vh] overflow-auto rounded-lg bg-muted/50 p-3 font-mono text-xs leading-relaxed">
                    {JSON.stringify(
                      {
                        ...(lastResponseData.toolCalls?.length && { toolCalls: lastResponseData.toolCalls }),
                        content: lastResponseData.content,
                        usage: {
                          promptTokens: lastResponseData.usage.promptTokens,
                          ...(lastResponseData.usage.cachedTokens ? { cachedTokens: lastResponseData.usage.cachedTokens } : {}),
                          completionTokens: lastResponseData.usage.completionTokens,
                          ...(lastResponseData.usage.reasoningTokens ? { reasoningTokens: lastResponseData.usage.reasoningTokens } : {}),
                          totalTokens: lastResponseData.usage.promptTokens + lastResponseData.usage.completionTokens,
                          ...(lastResponseData.usage.costUsd !== undefined ? { costUsd: lastResponseData.usage.costUsd } : {}),
                        },
                        ...(Object.keys(lastResponseData.headers).length > 0 && { headers: lastResponseData.headers }),
                      },
                      null,
                      2,
                    )}
                  </pre>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-8 text-center">
                    <Eye className="size-8 text-muted-foreground/30" />
                    <p className="text-sm text-muted-foreground">Send a message to see the response data.</p>
                  </div>
                )
              )}

              {sidePanel === "code" && (
                <PlaygroundCode
                  headless
                  model={model}
                  system={system}
                  messages={codeMessages}
                  apiMode={apiMode}
                  temperature={temperature}
                  maxTokens={maxTokens}
                  topP={topP}
                  gatewayUrl={gatewayUrl}
                  streamMode={streamMode}
                  retries={retries}
                  totalTimeoutSec={totalTimeoutSec}
                  perAttemptTimeoutSec={perAttemptTimeoutSec}
                  fallbackTargets={fallbackTargets}
                  providerOptions={buildProviderOptions(model, extendedThinking, thinkingBudget, topK, serviceTier)}
                  metadata={
                    metadataTags.filter((t) => t.key.trim().length > 0).length > 0
                      ? Object.fromEntries(
                          metadataTags
                            .filter((t) => t.key.trim().length > 0)
                            .map((t) => [t.key.trim(), t.value]),
                        )
                      : undefined
                  }
                  responseFormat={
                    responseFormatMode === "json_object"
                      ? { type: "json_object" }
                      : responseFormatMode === "json_schema"
                      ? (() => {
                          try {
                            return {
                              type: "json_schema" as const,
                              json_schema: {
                                name: jsonSchemaName.trim() || "response",
                                schema: JSON.parse(jsonSchemaText || "{}"),
                                strict: true,
                              },
                            };
                          } catch {
                            return undefined;
                          }
                        })()
                      : undefined
                  }
                  tools={
                    tools.filter((t) => t.name.trim()).length > 0
                      ? tools
                          .filter((t) => t.name.trim())
                          .map((t) => {
                            let parameters: Record<string, unknown> = { type: "object", properties: {} };
                            try {
                              parameters = JSON.parse(t.parametersText || "{}") as Record<string, unknown>;
                            } catch {
                              /* use default */
                            }
                            return {
                              name: t.name.trim(),
                              description: t.description.trim(),
                              parameters,
                            };
                          })
                      : undefined
                  }
                  toolChoice={tools.filter((t) => t.name.trim()).length > 0 ? sanitizeToolChoice(toolChoice, tools) : undefined}
                />
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
