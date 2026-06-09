"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Code2, Eye, Loader2, Plus, Send, Square, Trash2, X } from "lucide-react";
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
import { cn } from "@/lib/utils";
import type { PlaygroundNonStreamResponse, PlaygroundStreamLine } from "@/app/api/playground/chat/route";
import { DEFAULT_MODEL, FALLBACK_MODELS, PLAYGROUND_MODEL_GROUPS } from "./models";
import { PlaygroundCode } from "./playground-code";

type Message = { role: "user" | "assistant"; content: string };
type Usage = {
  promptTokens: number;
  completionTokens: number;
  cachedTokens?: number;
  reasoningTokens?: number;
};
type ProviderId = "openai" | "anthropic";
type FallbackTarget = { provider: ProviderId; model: string };

const GATEWAY_HEADERS = [
  "x-request-id",
  "x-ratelimit-limit-requests",
  "x-ratelimit-remaining-requests",
  "x-ratelimit-reset-requests",
  "x-ratelimit-limit-tokens",
  "x-ratelimit-remaining-tokens",
  "x-ratelimit-reset-tokens",
  "x-ratelimit-limit-input-tokens",
  "x-ratelimit-remaining-input-tokens",
  "x-ratelimit-reset-input-tokens",
  "x-ratelimit-limit-output-tokens",
  "x-ratelimit-remaining-output-tokens",
  "x-ratelimit-reset-output-tokens",
  "anthropic-ratelimit-requests-limit",
  "anthropic-ratelimit-requests-remaining",
  "anthropic-ratelimit-requests-reset",
  "anthropic-ratelimit-tokens-limit",
  "anthropic-ratelimit-tokens-remaining",
  "anthropic-ratelimit-tokens-reset",
  "anthropic-ratelimit-input-tokens-limit",
  "anthropic-ratelimit-input-tokens-remaining",
  "anthropic-ratelimit-input-tokens-reset",
  "anthropic-ratelimit-output-tokens-limit",
  "anthropic-ratelimit-output-tokens-remaining",
  "anthropic-ratelimit-output-tokens-reset",
  "retry-after",
] as const;

function modelProvider(modelId: string): "openai" | "anthropic" | "google" | null {
  for (const g of PLAYGROUND_MODEL_GROUPS) {
    if (g.models.some((m) => m.id === modelId)) return g.key;
  }
  return null;
}

function buildProviderOptions(
  model: string,
  extendedThinking: boolean,
  thinkingBudget: string,
  topK: string,
  serviceTier: string,
): { anthropic?: Record<string, unknown> } | undefined {
  if (modelProvider(model) !== "anthropic") return undefined;
  const opts: Record<string, unknown> = {};
  if (extendedThinking) {
    opts.thinking = {
      type: "enabled",
      ...(thinkingBudget !== "" && { budget_tokens: parseInt(thinkingBudget, 10) }),
    };
  }
  if (topK !== "") opts.top_k = parseInt(topK, 10);
  if (serviceTier !== "") opts.service_tier = serviceTier;
  return Object.keys(opts).length > 0 ? { anthropic: opts } : undefined;
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === "string" && body.error.length > 0) {
      return body.error;
    }
  } catch {
    /* fall through to status text */
  }
  return `Request failed (${res.status})`;
}


export function PlaygroundClient({ gatewayUrl }: { gatewayUrl: string }) {
  // ── Settings state ──────────────────────────────────────────────────────────
  const [model, setModel] = useState<string>(DEFAULT_MODEL);
  const [system, setSystem] = useState("");
  const [temperature, setTemperature] = useState("");
  const [maxTokens, setMaxTokens] = useState("");
  const [topP, setTopP] = useState("");
  // ── Conversation state ──────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<Usage | null>(null);

  // ── Reliability state ───────────────────────────────────────────────────────
  const [retries, setRetries] = useState("");
  const [totalTimeoutSec, setTotalTimeoutSec] = useState("");
  const [perAttemptTimeoutSec, setPerAttemptTimeoutSec] = useState("");
  const [fallbackTargets, setFallbackTargets] = useState<FallbackTarget[]>([]);

  // ── Response format / structured outputs ────────────────────────────────────
  const [responseFormatMode, setResponseFormatMode] = useState<"off" | "json_object" | "json_schema">("off");
  const [jsonSchemaName, setJsonSchemaName] = useState("response");
  const [jsonSchemaText, setJsonSchemaText] = useState("");
  const [showResponseFormat, setShowResponseFormat] = useState(false);

  // ── Provider-specific options (Anthropic) ──────────────────────────────────
  const [extendedThinking, setExtendedThinking] = useState(false);
  const [thinkingBudget, setThinkingBudget] = useState("5000");
  const [topK, setTopK] = useState("");
  const [serviceTier, setServiceTier] = useState("");

  // ── Metadata tags ───────────────────────────────────────────────────────────
  const [metadataTags, setMetadataTags] = useState<{ key: string; value: string }[]>([]);

  // ── UI toggles ──────────────────────────────────────────────────────────────
  const [streamMode, setStreamMode] = useState(true);
  const [showCode, setShowCode] = useState(false);
  const [showReliability, setShowReliability] = useState(false);
  const [showProviderOptions, setShowProviderOptions] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"request" | "response">("request");
  const [lastRequestBody, setLastRequestBody] = useState<Record<string, unknown> | null>(null);
  const [lastResponseData, setLastResponseData] = useState<{ content: string; usage: Usage; headers: Record<string, string> } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom whenever the transcript grows.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function handleSend() {
    const trimmed = input.trim();
    if (isStreaming || trimmed.length === 0) return;

    const userMsg: Message = { role: "user", content: trimmed };
    // `history` is what we send to the API — confirmed turns only.
    const history: Message[] = [...messages, userMsg];

    // Optimistically add the user message and an empty assistant placeholder.
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setIsStreaming(true);
    setError(null);
    setUsage(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // Build reliability controls — only include fields the user has set.
      const validTargets = fallbackTargets.filter((t) => t.model.trim().length > 0);
      const fallbackBody =
        validTargets.length > 0
          ? {
              enabled: true,
              targets: validTargets.map((t) => ({
                provider: t.provider,
                model: t.model.trim(),
              })),
            }
          : undefined;
      const retryBody = retries !== "" ? { maxAttempts: parseInt(retries, 10) } : undefined;
      const timeoutBody =
        totalTimeoutSec !== "" || perAttemptTimeoutSec !== ""
          ? {
              ...(totalTimeoutSec !== "" && {
                totalMs: Math.round(parseFloat(totalTimeoutSec) * 1000),
              }),
              ...(perAttemptTimeoutSec !== "" && {
                perAttemptMs: Math.round(parseFloat(perAttemptTimeoutSec) * 1000),
              }),
            }
          : undefined;

      const validTags = metadataTags.filter((t) => t.key.trim().length > 0);
      const metadataBody =
        validTags.length > 0
          ? Object.fromEntries(validTags.map((t) => [t.key.trim(), t.value]))
          : undefined;

      let responseFormatBody: Record<string, unknown> | undefined;
      if (responseFormatMode === "json_object") {
        responseFormatBody = { type: "json_object" };
      } else if (responseFormatMode === "json_schema") {
        let schema: unknown;
        try {
          schema = JSON.parse(jsonSchemaText || "{}");
        } catch {
          setIsStreaming(false);
          toast.error("JSON Schema is not valid JSON. Fix it before sending.");
          return;
        }
        responseFormatBody = {
          type: "json_schema",
          json_schema: {
            name: jsonSchemaName.trim() || "response",
            schema,
            strict: true,
          },
        };
      }

      const requestPayload: Record<string, unknown> = {
        model,
        system: system.trim() || undefined,
        messages: history,
        temperature: temperature !== "" ? parseFloat(temperature) : undefined,
        maxTokens: maxTokens !== "" ? parseInt(maxTokens, 10) : undefined,
        topP: topP !== "" ? parseFloat(topP) : undefined,
        fallback: fallbackBody,
        retry: retryBody,
        timeout: timeoutBody,
        stream: streamMode,
        providerOptions: buildProviderOptions(model, extendedThinking, thinkingBudget, topK, serviceTier),
        metadata: metadataBody,
        responseFormat: responseFormatBody,
      };
      setLastRequestBody(requestPayload);
      setLastResponseData(null);

      const res = await fetch("/api/playground/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify(requestPayload),
      });

      if (!res.ok) {
        const message = await readError(res);
        setMessages(history); // remove empty assistant placeholder
        setError(message);
        toast.error(message);
        return;
      }

      // Capture gateway observability headers from the successful response.
      const capturedHeaders: Record<string, string> = {};
      for (const name of GATEWAY_HEADERS) {
        const val = res.headers.get(name);
        if (val !== null) capturedHeaders[name] = val;
      }

      // ── Non-streaming: single JSON response ──────────────────────────────
      if (!streamMode) {
        const data = (await res.json()) as PlaygroundNonStreamResponse;
        setMessages([...history, { role: "assistant", content: data.content }]);
        setUsage(data.usage);
        setLastResponseData({ content: data.content, usage: data.usage, headers: capturedHeaders });
        return;
      }

      // ── Streaming: parse NDJSON ───────────────────────────────────────────
      // Each newline-terminated line is either a content delta {"t":"d","c":"..."}
      // or a final usage event {"t":"u","p":X,"c":Y}.
      if (!res.body) {
        setMessages(history);
        setError("No response body.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamedContent = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          if (!line) continue;

          let event: PlaygroundStreamLine;
          try {
            event = JSON.parse(line) as PlaygroundStreamLine;
          } catch {
            continue; // malformed line — skip
          }

          if (event.t === "d") {
            const delta = event.c;
            streamedContent += delta;
            setMessages((prev) => {
              const updated = [...prev];
              const last = updated[updated.length - 1];
              if (last?.role === "assistant") {
                updated[updated.length - 1] = {
                  ...last,
                  content: last.content + delta,
                };
              }
              return updated;
            });
          } else if (event.t === "u") {
            const newUsage: Usage = {
              promptTokens: event.p,
              completionTokens: event.c,
              ...(event.ca !== undefined && event.ca > 0 ? { cachedTokens: event.ca } : {}),
              ...(event.r !== undefined && event.r > 0 ? { reasoningTokens: event.r } : {}),
            };
            setUsage(newUsage);
            setLastResponseData({ content: streamedContent, usage: newUsage, headers: capturedHeaders });
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        if (!streamMode) {
          // Non-streaming abort: nothing rendered yet, remove the empty placeholder.
          setMessages(history);
        }
        // Streaming abort: keep whatever streamed so far, just stop.
        return;
      }
      // Remove empty assistant placeholder on hard error.
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.content === "") {
          return prev.slice(0, -1);
        }
        return prev;
      });
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
      toast.error(message);
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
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

  // Messages passed to the code panel — filter out the empty streaming placeholder.
  const codeMessages = messages.filter((m) => m.content.trim().length > 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        {/* ── Settings panel ── */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Settings</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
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
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLAYGROUND_MODEL_GROUPS.map((group) => (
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

            {/* ── Generation parameters ── */}
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Temperature
                </label>
                <Input
                  type="number"
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  placeholder="1"
                  min={0}
                  max={2}
                  step={0.1}
                  disabled={isStreaming}
                />
                <span className="text-[11px] text-muted-foreground">0 – 2</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Max tokens
                </label>
                <Input
                  type="number"
                  value={maxTokens}
                  onChange={(e) => setMaxTokens(e.target.value)}
                  placeholder="default"
                  min={1}
                  max={16384}
                  step={1}
                  disabled={isStreaming}
                />
                <span className="text-[11px] text-muted-foreground">
                  1 – 16 384
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Top P
                </label>
                <Input
                  type="number"
                  value={topP}
                  onChange={(e) => setTopP(e.target.value)}
                  placeholder="1"
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={isStreaming}
                />
                <span className="text-[11px] text-muted-foreground">0 – 1</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                System prompt{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <Textarea
                value={system}
                onChange={(e) => setSystem(e.target.value)}
                placeholder="You are a helpful assistant."
                className="min-h-20"
                disabled={isStreaming}
              />
            </div>

            {/* ── Streaming toggle ── */}
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">
                Streaming
              </label>
              <button
                type="button"
                role="switch"
                aria-checked={streamMode}
                onClick={() => { if (!isStreaming) setStreamMode((v) => !v); }}
                disabled={isStreaming}
                className={cn(
                  "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors disabled:opacity-50",
                  streamMode ? "bg-foreground" : "bg-muted-foreground/30",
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
                className="flex w-full items-center justify-between text-sm font-medium text-foreground"
              >
                Response Format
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

            {/* ── Provider Options (Anthropic only) ── */}
            {modelProvider(model) === "anthropic" && (
              <div className="border-t border-border/50 pt-3">
                <button
                  type="button"
                  onClick={() => setShowProviderOptions((v) => !v)}
                  className="flex w-full items-center justify-between text-sm font-medium text-foreground"
                >
                  Provider Options
                  <ChevronDown
                    className={cn(
                      "size-3.5 text-muted-foreground transition-transform duration-200",
                      showProviderOptions && "rotate-180",
                    )}
                  />
                </button>

                {showProviderOptions && (
                  <div className="mt-3 flex flex-col gap-3">
                    {/* Extended Thinking */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-0.5">
                        <label className="text-xs font-medium text-foreground">
                          Extended Thinking
                        </label>
                        <span className="text-[11px] text-muted-foreground">
                          Chain-of-thought reasoning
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

            {/* ── Reliability ── */}
            <div className="border-t border-border/50 pt-3">
              <button
                type="button"
                onClick={() => setShowReliability((v) => !v)}
                className="flex w-full items-center justify-between text-sm font-medium text-foreground"
              >
                Reliability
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

                  {/* Fallback targets */}
                  <div className="flex flex-col gap-2">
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
                            const firstModel = FALLBACK_MODELS[provider][0]?.id ?? "";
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
                            {FALLBACK_MODELS[target.provider].map((m) => (
                              <SelectItem key={m.id} value={m.id} className="text-xs">
                                {m.label}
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
                            { provider: "openai", model: FALLBACK_MODELS.openai[0]?.id ?? "" },
                          ])
                        }
                        disabled={isStreaming}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
                      >
                        <Plus className="size-3" />
                        Add fallback target
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ── Metadata ── */}
            <div className="border-t border-border/50 pt-3">
              <button
                type="button"
                onClick={() => setShowMetadata((v) => !v)}
                className="flex w-full items-center justify-between text-sm font-medium text-foreground"
              >
                Metadata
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

        {/* ── Conversation panel ── */}
        <Card className="flex min-h-[600px] flex-col">
          <CardHeader className="flex-none">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Conversation</CardTitle>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowInspector((v) => !v)}
                  className={cn(
                    "h-7 gap-1.5 text-xs",
                    showInspector
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Eye className="size-3.5" />
                  {showInspector ? "Hide inspect" : "Inspect"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCode((v) => !v)}
                  className={cn(
                    "h-7 gap-1.5 text-xs",
                    showCode
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Code2 className="size-3.5" />
                  {showCode ? "Hide code" : "View code"}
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
                <p className="text-sm text-muted-foreground">
                  Send a message to start the conversation.
                </p>
              ) : (
                <div className="flex flex-col gap-4">
                  {messages.map((msg, i) => (
                    <div
                      key={i}
                      className={cn(
                        "flex gap-2.5",
                        msg.role === "user" ? "justify-end" : "justify-start",
                      )}
                    >
                      {msg.role === "assistant" && (
                        <div className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-[10px] font-semibold text-muted-foreground">
                          AI
                        </div>
                      )}
                      <div
                        className={cn(
                          "max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm",
                          msg.role === "user"
                            ? "bg-brand-subtle text-foreground"
                            : "border border-border bg-background text-foreground",
                        )}
                      >
                        {msg.content.length > 0 ? (
                          <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed">
                            {msg.content}
                          </pre>
                        ) : (
                          <Loader2 className="size-4 animate-spin text-muted-foreground" />
                        )}
                      </div>
                      {msg.role === "user" && (
                        <div className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-[10px] font-semibold text-muted-foreground">
                          You
                        </div>
                      )}
                    </div>
                  ))}
                  {/* Anchor for auto-scroll */}
                  <div ref={bottomRef} />
                </div>
              )}
            </div>

            {/* ── Usage stats + logs link ── */}
            {usage && !isStreaming && (
              <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                <span>
                  {usage.promptTokens.toLocaleString()} prompt
                  {usage.cachedTokens ? ` (${usage.cachedTokens.toLocaleString()} cached)` : ""} ·{" "}
                  {usage.completionTokens.toLocaleString()} completion
                  {usage.reasoningTokens ? ` (${usage.reasoningTokens.toLocaleString()} reasoning)` : ""} ·{" "}
                  {(usage.promptTokens + usage.completionTokens).toLocaleString()} total tokens
                </span>
                <Link
                  href="/dashboard/request-logs"
                  className="font-medium text-brand-strong hover:underline"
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
            <div className="flex flex-col gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder="Type a message…"
                className="min-h-20 resize-none"
                disabled={isStreaming}
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">
                  ⌘↵ / Ctrl+↵ to send
                </span>
                <div className="flex gap-2">
                  {isStreaming ? (
                    <Button variant="outline" size="sm" onClick={handleStop}>
                      <Square className="size-3.5" />
                      Stop
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={handleSend}
                      disabled={input.trim().length === 0}
                    >
                      <Send className="size-3.5" />
                      Send
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Inspector panel (collapsible) ── */}
      {showInspector && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Inspector</CardTitle>
              <div className="flex overflow-hidden rounded-md border border-border text-xs">
                <button
                  type="button"
                  onClick={() => setInspectorTab("request")}
                  className={cn(
                    "px-3 py-1",
                    inspectorTab === "request"
                      ? "bg-muted font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Request
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab("response")}
                  className={cn(
                    "border-l border-border px-3 py-1",
                    inspectorTab === "response"
                      ? "bg-muted font-medium text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Response
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {inspectorTab === "request" ? (
              lastRequestBody !== null ? (
                <pre className="max-h-96 overflow-auto rounded-lg bg-muted/50 p-4 font-mono text-xs leading-relaxed">
                  {JSON.stringify(lastRequestBody, null, 2)}
                </pre>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Send a message to see the request payload.
                </p>
              )
            ) : lastResponseData !== null ? (
              <pre className="max-h-96 overflow-auto rounded-lg bg-muted/50 p-4 font-mono text-xs leading-relaxed">
                {JSON.stringify(
                  {
                    content: lastResponseData.content,
                    usage: {
                      promptTokens: lastResponseData.usage.promptTokens,
                      ...(lastResponseData.usage.cachedTokens
                        ? { cachedTokens: lastResponseData.usage.cachedTokens }
                        : {}),
                      completionTokens: lastResponseData.usage.completionTokens,
                      ...(lastResponseData.usage.reasoningTokens
                        ? { reasoningTokens: lastResponseData.usage.reasoningTokens }
                        : {}),
                      totalTokens:
                        lastResponseData.usage.promptTokens +
                        lastResponseData.usage.completionTokens,
                    },
                    ...(Object.keys(lastResponseData.headers).length > 0 && {
                      headers: lastResponseData.headers,
                    }),
                  },
                  null,
                  2,
                )}
              </pre>
            ) : (
              <p className="text-sm text-muted-foreground">
                Send a message to see the response data.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Code panel (collapsible) ── */}
      {showCode && (
        <PlaygroundCode
          model={model}
          system={system}
          messages={codeMessages}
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
        />
      )}
    </div>
  );
}
