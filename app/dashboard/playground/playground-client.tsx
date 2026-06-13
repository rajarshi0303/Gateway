"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Braces,
  ChevronDown,
  Code2,
  Eye,
  Link2 as LinkIcon,
  Paperclip,
  Plus,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Tag,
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
import type { PlaygroundNonStreamResponse, PlaygroundStreamLine } from "@/app/api/playground/chat/route";
import { DEFAULT_MODEL, FALLBACK_MODELS, PLAYGROUND_MODEL_GROUPS, modelSupportsVision } from "./models";
import { parseRateLimit } from "./rate-limit";
import { PlaygroundCode } from "./playground-code";
import { PlaygroundTemplates } from "./playground-templates";
import type { PromptTemplate } from "./template-state";
import { playgroundSettingsSchema, type PlaygroundSettings } from "@/lib/validations/prompt-templates";

const LAST_TEMPLATE_STORAGE_KEY = "playground:lastTemplateId";

// Default settings snapshot, derived from the schema defaults (single source of
// truth) — used to reset the panel back to a blank state.
const DEFAULT_PLAYGROUND_SETTINGS: PlaygroundSettings = playgroundSettingsSchema.parse({});

// ── Message types ─────────────────────────────────────────────────────────────

type ToolCallItem = { id: string; name: string; arguments: string };

// OpenAI-shaped user content parts (vision). The gateway forwards these to
// OpenAI verbatim and translates `image_url` blocks to Anthropic image blocks.
type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

// A staged image attachment before it's sent. `url` is a base64 data URL
// (kind "file") or an http(s) URL (kind "url").
type Attachment = { id: string; url: string; name?: string; kind: "file" | "url" };

type Message =
  | { role: "user"; content: string | ContentPart[] }
  | { role: "assistant"; content: string; toolCalls?: ToolCallItem[] }
  | { role: "tool"; tool_call_id: string; content: string; toolName?: string };

// Extract the rendered text from a (possibly multimodal) user content value.
function contentText(content: string | ContentPart[]): string {
  if (typeof content === "string") return content;
  return content
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("\n");
}

// Extract image URLs from a (possibly multimodal) user content value.
function contentImages(content: string | ContentPart[]): string[] {
  if (typeof content === "string") return [];
  return content
    .filter((p): p is { type: "image_url"; image_url: { url: string } } => p.type === "image_url")
    .map((p) => p.image_url.url);
}

// Client-side attachment validation. Matches both providers' documented image
// support and stays well under the backend's 25MB JSON limit after base64.
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_ATTACHMENTS = 5;

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

// A forced tool_choice may reference a tool that was renamed or removed; fall
// back to "auto" so the request doesn't fail upstream.
function sanitizeToolChoice(choice: ToolChoice, toolDefs: ToolDef[]): ToolChoice {
  if (
    typeof choice === "object" &&
    !toolDefs.some((t) => t.name.trim() === choice.function.name)
  ) {
    return "auto";
  }
  return choice;
}

// Build user-message content from text + staged images: a plain string when
// there are no images (preserves the existing payload shape), otherwise an
// OpenAI content-part array (text first, then one image_url part per image).
function buildUserContent(text: string, staged: Attachment[]): string | ContentPart[] {
  if (staged.length === 0) return text;
  return [
    ...(text.length > 0 ? [{ type: "text" as const, text }] : []),
    ...staged.map((a) => ({ type: "image_url" as const, image_url: { url: a.url } })),
  ];
}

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
// Chat-Completions-shaped tool_choice: the string modes plus a forced function.
type ToolChoice = "auto" | "required" | "none" | { type: "function"; function: { name: string } };

// ── API message conversion ────────────────────────────────────────────────────

type ApiMessage =
  | { role: "user"; content: string | ContentPart[] }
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

// ── Example prompts ───────────────────────────────────────────────────────────
// Shown in the empty conversation state to give users a one-click starting point.

const EXAMPLE_PROMPTS: { label: string; description: string; prompt: string }[] = [
  {
    label: "Explain a concept",
    description: "Plain-English breakdown",
    prompt: "Explain how vector embeddings power semantic search, in two short paragraphs.",
  },
  {
    label: "Write code",
    description: "Generate a snippet",
    prompt: "Write a TypeScript function that debounces an async function and cancels in-flight calls.",
  },
  {
    label: "Summarize",
    description: "Condense a topic",
    prompt: "Summarize the pros and cons of multi-provider LLM routing for a production app.",
  },
  {
    label: "Brainstorm",
    description: "Open-ended ideas",
    prompt: "Give me 5 distinctive product-name ideas for an AI gateway startup, with a one-line rationale each.",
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

export function PlaygroundClient({
  gatewayUrl,
  initialTemplates,
}: {
  gatewayUrl: string;
  initialTemplates: PromptTemplate[];
}) {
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

  // ── Image attachments (vision) ──────────────────────────────────────────────
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentIdRef = useRef(0);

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
  const [toolChoice, setToolChoice] = useState<ToolChoice>("auto");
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

  // Images are supported only for vision-capable models in Chat mode (the
  // Responses route uses a different input shape and is out of scope).
  const visionEnabled = !isResponsesMode && modelSupportsVision(model);

  // Snap to the first OpenAI model when entering Responses mode from a non-OpenAI
  // model. Handled in the click handler (not an effect) to avoid cascading renders.
  function handleApiModeChange(newMode: "chat" | "responses") {
    if (newMode === "responses" && modelProvider(model) !== "openai") {
      const firstOpenAI = PLAYGROUND_MODEL_GROUPS.find((g) => g.key === "openai")?.models[0];
      if (firstOpenAI) setModel(firstOpenAI.id);
    }
    // Image input is Chat-mode only — drop any staged attachments.
    if (newMode === "responses") clearAttachments();
    setApiMode(newMode);
  }

  // ── UI toggles ──────────────────────────────────────────────────────────────
  const [streamMode, setStreamMode] = useState(true);
  const [showReliability, setShowReliability] = useState(false);
  const [showProviderOptions, setShowProviderOptions] = useState(false);
  const [showMetadata, setShowMetadata] = useState(false);
  const [sidePanel, setSidePanel] = useState<"request" | "response" | "code" | null>(null);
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

  // ── Prompt templates ────────────────────────────────────────────────────────
  const [templates, setTemplates] = useState<PromptTemplate[]>(initialTemplates);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);

  // A snapshot of the current persistent settings (excludes conversation state
  // and UI-only toggles). Mirrors playgroundSettingsSchema.
  const currentSettings: PlaygroundSettings = {
    model,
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
    apiMode,
    streamMode,
  };

  // Populate the panel from a saved template. Values come from a snapshot that
  // was produced by the UI, so they're applied directly.
  function applySettings(s: PlaygroundSettings) {
    setModel(s.model);
    setSystem(s.system);
    setTemperature(s.temperature);
    setMaxTokens(s.maxTokens);
    setTopP(s.topP);
    setRetries(s.retries);
    setTotalTimeoutSec(s.totalTimeoutSec);
    setPerAttemptTimeoutSec(s.perAttemptTimeoutSec);
    setFallbackTargets(s.fallbackTargets);
    setResponseFormatMode(s.responseFormatMode);
    setJsonSchemaName(s.jsonSchemaName);
    setJsonSchemaText(s.jsonSchemaText);
    setTools(s.tools);
    setToolChoice(s.toolChoice);
    setExtendedThinking(s.extendedThinking);
    setThinkingBudget(s.thinkingBudget);
    setTopK(s.topK);
    setServiceTier(s.serviceTier);
    setMetadataTags(s.metadataTags);
    setApiMode(s.apiMode);
    setStreamMode(s.streamMode);
  }

  // Reset the whole settings panel to defaults and deselect the active template
  // (clears the persisted selection via the localStorage effect below). The
  // conversation is left untouched — that's what the transcript "Clear" is for.
  function resetSettings() {
    applySettings(DEFAULT_PLAYGROUND_SETTINGS);
    setSelectedTemplateId(null);
  }

  // Restore the last-selected template on mount: re-select it and apply its
  // settings so the user resumes where they left off. Runs once.
  useEffect(() => {
    const lastId = localStorage.getItem(LAST_TEMPLATE_STORAGE_KEY);
    if (!lastId) return;
    const template = initialTemplates.find((t) => t.id === lastId);
    if (template) {
      // Restoring client-only persisted state on mount necessarily calls
      // setState in an effect (localStorage isn't available during render).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      applySettings(template.settings);
      setSelectedTemplateId(template.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist the selected template id across refreshes.
  useEffect(() => {
    if (selectedTemplateId) {
      localStorage.setItem(LAST_TEMPLATE_STORAGE_KEY, selectedTemplateId);
    } else {
      localStorage.removeItem(LAST_TEMPLATE_STORAGE_KEY);
    }
  }, [selectedTemplateId]);

  // Drop staged image attachments — called from the model/mode handlers when
  // image support is no longer available (mirrors the imperative reset pattern
  // used for Anthropic-only options, avoiding setState-in-effect).
  function clearAttachments() {
    setAttachments([]);
    setShowUrlInput(false);
  }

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
      const safeToolChoice = sanitizeToolChoice(toolChoice, validTools);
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
            ...(toolsBody && { tools: toolsBody, tool_choice: safeToolChoice }),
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
            ...(toolsBody && { tools: toolsBody, tool_choice: safeToolChoice }),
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
        <Card className="lg:sticky lg:top-6 h-fit gap-4 py-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <SlidersHorizontal className="size-4 text-muted-foreground" />
              Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {/* ── Templates ── */}
            <PlaygroundTemplates
              templates={templates}
              setTemplates={setTemplates}
              selectedId={selectedTemplateId}
              onSelect={setSelectedTemplateId}
              currentSettings={currentSettings}
              onApply={applySettings}
              onReset={resetSettings}
            />

            {/* ── API Mode ── */}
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
                          className="min-h-[17rem] rounded-none border-0 bg-muted/10 font-mono text-xs shadow-none focus-visible:ring-0"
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
            {modelProvider(model) === "anthropic" && (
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
