"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Code2, Eye, Loader2, Plus, Send, Square, Trash2, Wrench, X } from "lucide-react";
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
import type { PlaygroundNonStreamResponse, PlaygroundStreamLine } from "@/app/api/playground/chat/route";
import { DEFAULT_MODEL, FALLBACK_MODELS, PLAYGROUND_MODEL_GROUPS } from "./models";
import { PlaygroundCode } from "./playground-code";

// ── Message types ─────────────────────────────────────────────────────────────

type ToolCallItem = { id: string; name: string; arguments: string };

type Message =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: ToolCallItem[] }
  | { role: "tool"; tool_call_id: string; content: string; toolName?: string };

type Usage = {
  promptTokens: number;
  completionTokens: number;
  cachedTokens?: number;
  reasoningTokens?: number;
  costUsd?: number | null;
};

type ProviderId = "openai" | "anthropic";
type FallbackTarget = { provider: ProviderId; model: string };
type ToolDef = { name: string; description: string; parametersText: string };

// ── API message conversion ────────────────────────────────────────────────────

type ApiMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string | null; tool_calls?: { id: string; type: "function"; function: { name: string; arguments: string } }[] }
  | { role: "tool"; tool_call_id: string; content: string };

function toApiMessages(msgs: Message[]): ApiMessage[] {
  return msgs.map((m): ApiMessage => {
    if (m.role === "user") return { role: "user", content: m.content };
    if (m.role === "tool") return { role: "tool", tool_call_id: m.tool_call_id, content: m.content };
    // assistant
    if (m.toolCalls && m.toolCalls.length > 0) {
      return {
        role: "assistant",
        content: m.content || null,
        tool_calls: m.toolCalls.map((tc) => ({
          id: tc.id,
          type: "function" as const,
          function: { name: tc.name, arguments: tc.arguments },
        })),
      };
    }
    return { role: "assistant", content: m.content };
  });
}

// ── Constants ─────────────────────────────────────────────────────────────────
// GATEWAY_HEADERS imported from @/lib/playground-gateway

// ── Helpers ───────────────────────────────────────────────────────────────────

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

function formatArguments(args: string): string {
  try {
    return JSON.stringify(JSON.parse(args), null, 2);
  } catch {
    return args;
  }
}

// ── Tool presets ──────────────────────────────────────────────────────────────

const TOOL_PRESETS: { label: string; tool: ToolDef }[] = [
  {
    label: "get_weather",
    tool: {
      name: "get_weather",
      description: "Get the current weather for a location",
      parametersText: JSON.stringify(
        {
          type: "object",
          properties: {
            location: { type: "string", description: "City name, e.g. London" },
            unit: { type: "string", enum: ["celsius", "fahrenheit"], description: "Temperature unit" },
          },
          required: ["location"],
        },
        null,
        2,
      ),
    },
  },
  {
    label: "search_products",
    tool: {
      name: "search_products",
      description: "Search for products in the catalogue",
      parametersText: JSON.stringify(
        {
          type: "object",
          properties: {
            query: { type: "string", description: "Search query" },
            limit: { type: "number", description: "Max number of results to return" },
          },
          required: ["query"],
        },
        null,
        2,
      ),
    },
  },
  {
    label: "get_user",
    tool: {
      name: "get_user",
      description: "Retrieve a user record by ID",
      parametersText: JSON.stringify(
        {
          type: "object",
          properties: {
            user_id: { type: "string", description: "The user's unique identifier" },
          },
          required: ["user_id"],
        },
        null,
        2,
      ),
    },
  },
  {
    label: "create_task",
    tool: {
      name: "create_task",
      description: "Create a new task in the project management system",
      parametersText: JSON.stringify(
        {
          type: "object",
          properties: {
            title: { type: "string", description: "Task title" },
            assignee: { type: "string", description: "Username to assign the task to" },
            priority: { type: "string", enum: ["low", "medium", "high"] },
          },
          required: ["title"],
        },
        null,
        2,
      ),
    },
  },
];

// ── JSON validation helper ────────────────────────────────────────────────────

function validateJsonField(value: string): "valid" | "invalid" | "plain" {
  if (!value.trim()) return "plain";
  const firstChar = value.trim()[0];
  if (firstChar !== "{" && firstChar !== "[") return "plain"; // plain text, not trying to be JSON
  try {
    JSON.parse(value);
    return "valid";
  } catch {
    return "invalid";
  }
}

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

  // ── Tool calling ─────────────────────────────────────────────────────────────
  const [tools, setTools] = useState<ToolDef[]>([]);
  const [toolChoice, setToolChoice] = useState<"auto" | "required" | "none">("auto");
  const [showTools, setShowTools] = useState(false);

  // ── Provider-specific options (Anthropic) ──────────────────────────────────
  const [extendedThinking, setExtendedThinking] = useState(false);
  const [thinkingBudget, setThinkingBudget] = useState("5000");
  const [topK, setTopK] = useState("");
  const [serviceTier, setServiceTier] = useState("");

  // ── Metadata tags ───────────────────────────────────────────────────────────
  const [metadataTags, setMetadataTags] = useState<{ key: string; value: string }[]>([]);

  // ── API mode ────────────────────────────────────────────────────────────────
  const [apiMode, setApiMode] = useState<"chat" | "responses">("chat");
  const isResponsesMode = apiMode === "responses";

  // Snap to the first OpenAI model when entering Responses mode from a non-OpenAI
  // model. Handled in the click handler (not an effect) to avoid cascading renders.
  function handleApiModeChange(newMode: "chat" | "responses") {
    if (newMode === "responses" && modelProvider(model) !== "openai") {
      const firstOpenAI = PLAYGROUND_MODEL_GROUPS.find((g) => g.key === "openai")?.models[0];
      if (firstOpenAI) setModel(firstOpenAI.id);
    }
    setApiMode(newMode);
  }

  // ── UI toggles ──────────────────────────────────────────────────────────────
  const [streamMode, setStreamMode] = useState(true);
  const [showCode, setShowCode] = useState(false);
  const [showReliability, setShowReliability] = useState(false);
  const [showProviderOptions, setShowProviderOptions] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);
  const [showInspector, setShowInspector] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"request" | "response">("request");
  const [lastRequestBody, setLastRequestBody] = useState<Record<string, unknown> | null>(null);
  const [lastResponseData, setLastResponseData] = useState<{
    content: string;
    toolCalls?: ToolCallItem[];
    usage: Usage;
    headers: Record<string, string>;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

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
      // Build reliability controls.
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

      // Build tool definitions.
      const validTools = tools.filter((t) => t.name.trim().length > 0);
      for (const t of validTools) {
        if (t.parametersText?.trim()) {
          try {
            JSON.parse(t.parametersText);
          } catch {
            setIsStreaming(false);
            toast.error(`Tool "${t.name.trim()}" has invalid JSON in parameters. Fix it before sending.`);
            return;
          }
        }
      }
      const toolsBody =
        validTools.length > 0
          ? validTools.map((t) => {
              let parameters: Record<string, unknown> = { type: "object", properties: {} };
              try {
                parameters = JSON.parse(t.parametersText || "{}") as Record<string, unknown>;
              } catch {
                /* use default */
              }
              return {
                type: "function" as const,
                function: {
                  name: t.name.trim(),
                  ...(t.description.trim() && { description: t.description.trim() }),
                  parameters,
                },
              };
            })
          : undefined;

      const allMessages = toApiMessages(history);
      // Responses mode supports structured outputs + tools (translated to the
      // Responses shapes by the BFF route); tool round-trips are sent as-is and
      // converted to function_call / function_call_output input items there.
      // Reliability + provider options remain chat-only (intentionally hidden).
      const requestPayload: Record<string, unknown> = isResponsesMode
        ? {
            model,
            system: system.trim() || undefined,
            messages: allMessages,
            temperature: temperature !== "" ? parseFloat(temperature) : undefined,
            maxTokens: maxTokens !== "" ? parseInt(maxTokens, 10) : undefined,
            topP: topP !== "" ? parseFloat(topP) : undefined,
            stream: streamMode,
            metadata: metadataBody,
            responseFormat: responseFormatBody,
            ...(toolsBody && { tools: toolsBody, tool_choice: toolChoice }),
            // Reliability: retry + timeout apply to Responses (fallback does not).
            retry: retryBody,
            timeout: timeoutBody,
          }
        : {
            model,
            system: system.trim() || undefined,
            messages: allMessages,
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
            ...(toolsBody && { tools: toolsBody, tool_choice: toolChoice }),
          };
      setLastRequestBody(requestPayload);
      setLastResponseData(null);

      const endpoint = isResponsesMode ? "/api/playground/responses" : "/api/playground/chat";
      const res = await fetch(endpoint, {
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
      if (!res.body) {
        setMessages(history);
        setError("No response body.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let streamedContent = "";
      let streamedToolCalls: ToolCallItem[] | undefined;

      function processStreamEvent(event: PlaygroundStreamLine) {
        if (event.t === "d") {
          const delta = event.c;
          streamedContent += delta;
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.role === "assistant") {
              updated[updated.length - 1] = { ...last, content: last.content + delta };
            }
            return updated;
          });
        } else if (event.t === "tc") {
          streamedToolCalls = event.calls as ToolCallItem[];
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
        } else if (event.t === "u") {
          const newUsage: Usage = {
            promptTokens: event.p,
            completionTokens: event.c,
            ...(event.ca !== undefined && event.ca > 0 ? { cachedTokens: event.ca } : {}),
            ...(event.r !== undefined && event.r > 0 ? { reasoningTokens: event.r } : {}),
            ...(event.cost !== undefined ? { costUsd: event.cost } : {}),
          };
          setUsage(newUsage);
          setLastResponseData({
            content: streamedContent,
            ...(streamedToolCalls && { toolCalls: streamedToolCalls }),
            usage: newUsage,
            headers: capturedHeaders,
          });
        }
      }

      function drainBuffer() {
        let newlineIndex: number;
        while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
          const line = buffer.slice(0, newlineIndex).trim();
          buffer = buffer.slice(newlineIndex + 1);
          if (!line) continue;
          let event: PlaygroundStreamLine;
          try {
            event = JSON.parse(line) as PlaygroundStreamLine;
          } catch {
            continue;
          }
          processStreamEvent(event);
        }
      }

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          // Flush any pending multibyte state and process remaining buffer.
          buffer += decoder.decode();
          const remaining = buffer.trim();
          if (remaining) {
            try {
              processStreamEvent(JSON.parse(remaining) as PlaygroundStreamLine);
            } catch {
              // ignore malformed trailing bytes
            }
          }
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        drainBuffer();
      }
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
    if (isStreaming || trimmed.length === 0) return;

    const userMsg: Message = { role: "user", content: trimmed };
    const history: Message[] = [...messages, userMsg];

    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");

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

  // Full message history for the code panel (includes tool calls and results).
  const codeMessages = messages;

  // Last assistant message with tool calls (for showing result inputs).
  const lastMsg = messages[messages.length - 1];
  const pendingToolCalls =
    lastMsg?.role === "assistant" && lastMsg.toolCalls?.length ? lastMsg.toolCalls : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        {/* ── Settings panel ── */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Settings</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {/* ── API Mode ── */}
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">API Mode</label>
              <div className="flex rounded-md border border-border text-xs overflow-hidden">
                {(["chat", "responses"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => { if (!isStreaming) handleApiModeChange(mode); }}
                    disabled={isStreaming}
                    className={cn(
                      "flex-1 px-2 py-1.5 text-center transition-colors disabled:opacity-50",
                      mode === "responses" && "border-l border-border",
                      apiMode === mode
                        ? "bg-foreground font-medium text-background"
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
                  max={modelProvider(model) === "anthropic" ? 1 : 2}
                  step={0.1}
                  disabled={isStreaming}
                />
                <span className="text-[11px] text-muted-foreground">
                  {modelProvider(model) === "anthropic" ? "0 – 1" : "0 – 2"}
                </span>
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

            {/* ── Tools ── */}
            <div className="border-t border-border/50 pt-3">
              <button
                type="button"
                onClick={() => setShowTools((v) => !v)}
                className="flex w-full items-center justify-between text-sm font-medium text-foreground"
              >
                <span className="flex items-center gap-1.5">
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
                    Define functions the model can call. Supported natively on OpenAI and Anthropic via gateway translation.
                  </p>

                  {/* Example presets — shown when no tools are defined yet */}
                  {tools.length === 0 && (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-[10px] font-medium text-muted-foreground">Start with an example:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {TOOL_PRESETS.map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setTools([{ ...preset.tool }])}
                            disabled={isStreaming}
                            className="rounded border border-border px-2 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground hover:text-foreground disabled:opacity-50"
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {tools.map((tool, i) => (
                    <div key={i} className="flex flex-col gap-2 rounded-md border border-border p-2.5">
                      <div className="flex items-center gap-1.5">
                        <Wrench className="size-3 shrink-0 text-muted-foreground" />
                        <Input
                          value={tool.name}
                          onChange={(e) =>
                            setTools((prev) =>
                              prev.map((t, j) => j === i ? { ...t, name: e.target.value } : t),
                            )
                          }
                          placeholder="function_name"
                          className="h-7 flex-1 font-mono text-xs"
                          disabled={isStreaming}
                        />
                        <button
                          type="button"
                          onClick={() => setTools((prev) => prev.filter((_, j) => j !== i))}
                          disabled={isStreaming}
                          className="shrink-0 rounded-md p-1 text-muted-foreground hover:text-foreground disabled:opacity-50"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                      <Input
                        value={tool.description}
                        onChange={(e) =>
                          setTools((prev) =>
                            prev.map((t, j) => j === i ? { ...t, description: e.target.value } : t),
                          )
                        }
                        placeholder="Description (optional)"
                        className="h-7 text-xs"
                        disabled={isStreaming}
                      />
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-medium text-muted-foreground">
                          Parameters (JSON Schema)
                        </label>
                        <Textarea
                          value={tool.parametersText}
                          onChange={(e) =>
                            setTools((prev) =>
                              prev.map((t, j) => j === i ? { ...t, parametersText: e.target.value } : t),
                            )
                          }
                          placeholder={'{\n  "type": "object",\n  "properties": {\n    "location": { "type": "string" }\n  },\n  "required": ["location"]\n}'}
                          className="min-h-24 font-mono text-xs"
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
                      className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground disabled:opacity-50"
                    >
                      <Plus className="size-3" />
                      Add tool
                    </button>
                  )}

                  {/* Tool choice — only shown when tools are defined */}
                  {tools.some((t) => t.name.trim()) && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-medium text-foreground">Tool choice</label>
                      <div className="flex rounded-md border border-border text-xs overflow-hidden">
                        {(["auto", "required", "none"] as const).map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() => { if (!isStreaming) setToolChoice(choice); }}
                            disabled={isStreaming}
                            className={cn(
                              "flex-1 px-2 py-1.5 text-center capitalize transition-colors disabled:opacity-50",
                              choice !== "auto" && "border-l border-border",
                              toolChoice === choice
                                ? "bg-foreground font-medium text-background"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            {choice}
                          </button>
                        ))}
                      </div>
                    </div>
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

                  {/* Fallback targets — chat-only (no other provider has a Responses API) */}
                  {!isResponsesMode && <div className="flex flex-col gap-2">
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
                  </div>}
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

                    return (
                      <Fragment key={i}>
                        <div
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
                            {/* Text content */}
                            {msg.content.length > 0 && (
                              <pre className="wrap-break-word whitespace-pre-wrap font-sans leading-relaxed">
                                {msg.content}
                              </pre>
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
                                <Loader2 className="size-4 animate-spin text-muted-foreground" />
                              )}
                          </div>
                          {msg.role === "user" && (
                            <div className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-[10px] font-semibold text-muted-foreground">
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
              <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                <span>
                  {usage.promptTokens.toLocaleString()} input
                  {usage.cachedTokens ? ` (${usage.cachedTokens.toLocaleString()} cached)` : ""} ·{" "}
                  {usage.completionTokens.toLocaleString()} output
                  {usage.reasoningTokens ? ` (${usage.reasoningTokens.toLocaleString()} reasoning)` : ""} ·{" "}
                  {(usage.promptTokens + usage.completionTokens).toLocaleString()} total tokens
                  {usage.costUsd !== undefined ? ` · ${formatCostUsd(usage.costUsd)}` : ""}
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
                    ...(lastResponseData.toolCalls?.length && {
                      toolCalls: lastResponseData.toolCalls,
                    }),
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
                      ...(lastResponseData.usage.costUsd !== undefined
                        ? { costUsd: lastResponseData.usage.costUsd }
                        : {}),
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
          toolChoice={tools.filter((t) => t.name.trim()).length > 0 ? toolChoice : undefined}
        />
      )}
    </div>
  );
}
