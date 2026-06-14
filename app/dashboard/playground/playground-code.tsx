"use client";

import { useState } from "react";
import Link from "next/link";

import { CodeBlock } from "@/components/code-block";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { PlaygroundSettings } from "@/lib/validations/prompt-templates";
import { buildProviderOptions, sanitizeToolChoice } from "./playground-helpers";

type ToolCallItem = { id: string; name: string; arguments: string };

// OpenAI-shaped user content parts (vision). Mirrors the playground client.
type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

type Message =
  | { role: "user"; content: string | ContentPart[] }
  | { role: "assistant"; content: string; toolCalls?: ToolCallItem[] }
  | { role: "tool"; tool_call_id: string; content: string };

// Internal type for messages ready to be rendered in snippets.
type SnippetMsg =
  | { role: "system"; content: string }
  | { role: "user"; content: string | ContentPart[] }
  | { role: "assistant"; content: string; toolCalls?: ToolCallItem[] }
  | { role: "tool"; tool_call_id: string; content: string };

// True when a message carries renderable content (text string, content-part
// array, or tool calls).
function hasContent(m: Message): boolean {
  if (m.role === "tool") return true;
  if (m.role === "assistant" && m.toolCalls && m.toolCalls.length > 0) return true;
  if (typeof m.content === "string") return m.content.trim().length > 0;
  return m.content.length > 0;
}

// Plain text of a (possibly multimodal) content value — used where a snippet
// shape only accepts a string (e.g. the Responses API input items).
function asText(content: string | ContentPart[]): string {
  if (typeof content === "string") return content;
  return content
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("\n");
}

// Shorten base64 data URLs so generated snippets stay readable; http(s) URLs
// pass through unchanged.
function elideImageUrl(url: string): string {
  if (url.startsWith("data:")) {
    const comma = url.indexOf(",");
    const prefix = comma > 0 ? url.slice(0, comma + 1) : "data:";
    return `${prefix}<base64 image data>`;
  }
  return url;
}

// Responses API flattens a forced function tool_choice (`{type:"function",name}`
// instead of the Chat shape's nested `function`). String modes pass through.
type ToolChoiceProp = "auto" | "required" | "none" | { type: "function"; function: { name: string } };
function responsesToolChoiceValue(tc: ToolChoiceProp): string | { type: "function"; name: string } {
  return typeof tc === "string" ? tc : { type: "function", name: tc.function.name };
}

// Replace image data URLs in a content value with elided placeholders.
function elideContent(content: string | ContentPart[]): string | ContentPart[] {
  if (typeof content === "string") return content;
  return content.map((p) =>
    p.type === "image_url" ? { type: "image_url", image_url: { url: elideImageUrl(p.image_url.url) } } : p,
  );
}

type ProviderId = "openai" | "anthropic";
type FallbackTarget = { provider: ProviderId; model: string };

type AnthropicProviderOptions = {
  thinking?: { type: "enabled" | "disabled"; budget_tokens?: number };
  top_k?: number;
  service_tier?: string;
};

type ResponseFormat =
  | { type: "json_object" }
  | { type: "json_schema"; json_schema: { name: string; schema: unknown; strict?: boolean } };

type ToolDef = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type PlaygroundCodeProps = {
  model: string;
  system: string;
  messages: Message[];
  temperature: string;
  maxTokens: string;
  topP: string;
  gatewayUrl: string;
  streamMode: boolean;
  retries: string;
  totalTimeoutSec: string;
  perAttemptTimeoutSec: string;
  fallbackTargets: FallbackTarget[];
  providerOptions?: { anthropic?: AnthropicProviderOptions };
  metadata?: Record<string, string>;
  responseFormat?: ResponseFormat;
  tools?: ToolDef[];
  toolChoice?: "auto" | "required" | "none" | { type: "function"; function: { name: string } };
  // Intelligent routing envelope — only set for the "auto" pseudo-model (Chat).
  routing?: { goal: string; task?: string };
  apiMode?: "chat" | "responses";
  headless?: boolean;
};

type Lang = "typescript" | "python" | "curl";

const TABS: { key: Lang; label: string }[] = [
  { key: "typescript", label: "TypeScript" },
  { key: "python", label: "Python" },
  { key: "curl", label: "curl" },
];

export function PlaygroundCode(props: PlaygroundCodeProps) {
  const [lang, setLang] = useState<Lang>("typescript");

  const snippet =
    lang === "typescript"
      ? buildTS(props)
      : lang === "python"
        ? buildPython(props)
        : buildCurl(props);

  const langTabs = (
    <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
      {TABS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          onClick={() => setLang(key)}
          className={cn(
            "rounded-md px-3 py-1 text-xs font-medium transition-all",
            lang === key
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (props.headless) {
    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          {langTabs}
        </div>
        <p className="text-[11px] text-muted-foreground">
          Replace <code className="font-mono">YOUR_API_KEY</code> with a key from{" "}
          <Link href="/dashboard/api-keys" className="underline underline-offset-2 hover:text-foreground">
            API Keys
          </Link>.
        </p>
        <CodeBlock language={lang} code={snippet} />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-base">Code</CardTitle>
            <p className="text-xs text-muted-foreground">
              Equivalent request using the OpenAI SDK. Replace{" "}
              <code className="font-mono">YOUR_API_KEY</code> with a key from{" "}
              <Link
                href="/dashboard/api-keys"
                className="underline underline-offset-2 hover:text-foreground"
              >
                API Keys
              </Link>
              .
            </p>
          </div>
          {langTabs}
        </div>
      </CardHeader>
      <CardContent>
        <CodeBlock language={lang} code={snippet} />
      </CardContent>
    </Card>
  );
}

// Map a settings snapshot + conversation into the props the code generator
// needs. Shared by the chat playground (single model) and compare (one call per
// column, with a `model` override). Mirrors the request the BFF actually sends
// — provider options, response format, tools, and tool_choice are derived the
// same way `buildPlaygroundRequest` derives them.
export function buildCodeProps(
  settings: PlaygroundSettings,
  opts: { model: string; gatewayUrl: string; messages: Message[]; apiMode?: "chat" | "responses" },
): PlaygroundCodeProps {
  const validTools = settings.tools.filter((t) => t.name.trim());
  const tools: ToolDef[] | undefined =
    validTools.length > 0
      ? validTools.map((t) => {
          let parameters: Record<string, unknown> = { type: "object", properties: {} };
          try {
            parameters = JSON.parse(t.parametersText || "{}") as Record<string, unknown>;
          } catch {
            /* use default */
          }
          return { name: t.name.trim(), description: t.description.trim(), parameters };
        })
      : undefined;

  const metadataEntries = settings.metadataTags.filter((t) => t.key.trim().length > 0);

  let responseFormat: ResponseFormat | undefined;
  if (settings.responseFormatMode === "json_object") {
    responseFormat = { type: "json_object" };
  } else if (settings.responseFormatMode === "json_schema") {
    try {
      responseFormat = {
        type: "json_schema",
        json_schema: {
          name: settings.jsonSchemaName.trim() || "response",
          schema: JSON.parse(settings.jsonSchemaText || "{}"),
          strict: true,
        },
      };
    } catch {
      responseFormat = undefined;
    }
  }

  return {
    model: opts.model,
    system: settings.system,
    messages: opts.messages,
    apiMode: opts.apiMode ?? settings.apiMode,
    temperature: settings.temperature,
    maxTokens: settings.maxTokens,
    topP: settings.topP,
    gatewayUrl: opts.gatewayUrl,
    streamMode: settings.streamMode,
    retries: settings.retries,
    totalTimeoutSec: settings.totalTimeoutSec,
    perAttemptTimeoutSec: settings.perAttemptTimeoutSec,
    fallbackTargets: settings.fallbackTargets,
    providerOptions: buildProviderOptions(
      opts.model,
      settings.extendedThinking,
      settings.thinkingBudget,
      settings.topK,
      settings.serviceTier,
    ),
    metadata:
      metadataEntries.length > 0
        ? Object.fromEntries(metadataEntries.map((t) => [t.key.trim(), t.value]))
        : undefined,
    responseFormat,
    tools,
    toolChoice: tools ? sanitizeToolChoice(settings.toolChoice, validTools) : undefined,
    routing:
      opts.model === "auto"
        ? {
            goal: settings.routingGoal,
            ...(settings.routingTask.trim() && { task: settings.routingTask.trim() }),
          }
        : undefined,
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

// Converts a JS value to a Python literal (handles booleans, nested objects).
function toPyVal(v: unknown, depth = 0): string {
  if (v === null || v === undefined) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "number") return String(v);
  if (Array.isArray(v)) {
    if (v.length === 0) return "[]";
    const pad = "    ".repeat(depth + 1);
    const close = "    ".repeat(depth);
    return `[\n${v.map((item) => `${pad}${toPyVal(item, depth + 1)}`).join(",\n")}\n${close}]`;
  }
  if (typeof v === "object") {
    const entries = Object.entries(v as Record<string, unknown>);
    if (entries.length === 0) return "{}";
    const pad = "    ".repeat(depth + 1);
    const close = "    ".repeat(depth);
    return `{\n${entries.map(([k, val]) => `${pad}${JSON.stringify(k)}: ${toPyVal(val, depth + 1)}`).join(",\n")}\n${close}}`;
  }
  return JSON.stringify(v);
}

function resolvedMsgs(system: string, messages: Message[]): SnippetMsg[] {
  const out: SnippetMsg[] = [];
  if (system.trim()) out.push({ role: "system", content: system.trim() });
  const meaningful = messages.filter(hasContent);
  if (meaningful.length === 0) {
    out.push({ role: "user", content: "Your message here" });
    return out;
  }
  for (const m of meaningful) {
    if (m.role === "tool") {
      out.push({ role: "tool", tool_call_id: m.tool_call_id, content: m.content });
    } else if (m.role === "assistant") {
      out.push({ role: "assistant", content: m.content, ...(m.toolCalls && { toolCalls: m.toolCalls }) });
    } else {
      out.push({ role: "user", content: elideContent(m.content) });
    }
  }
  return out;
}

function truncated<T>(msgs: T[], limit: number) {
  if (msgs.length <= limit) return { shown: msgs, omitted: 0 };
  return {
    shown: [...msgs.slice(0, Math.floor(limit / 2)), ...msgs.slice(-1)],
    omitted: msgs.length - Math.floor(limit / 2) - 1,
  };
}

// Convert a SnippetMsg to a plain API message object (used in curl/JSON body).
function toApiObj(m: SnippetMsg): Record<string, unknown> {
  if (m.role === "tool") return { role: "tool", tool_call_id: m.tool_call_id, content: m.content };
  if (m.role === "assistant" && m.toolCalls && m.toolCalls.length > 0) {
    return {
      role: "assistant",
      content: m.content || null,
      tool_calls: m.toolCalls.map((tc) => ({
        id: tc.id,
        type: "function",
        function: { name: tc.name, arguments: tc.arguments },
      })),
    };
  }
  return { role: m.role, content: (m as { content: string | ContentPart[] }).content };
}

// Render a single message as TypeScript source lines (may be multi-line).
function renderMsgTS(m: SnippetMsg): string {
  if (m.role === "user" || m.role === "system") {
    return `    { role: "${m.role}", content: ${JSON.stringify(m.content)} },`;
  }
  if (m.role === "tool") {
    return `    { role: "tool", tool_call_id: ${JSON.stringify(m.tool_call_id)}, content: ${JSON.stringify(m.content)} },`;
  }
  // assistant with tool_calls — render as indented JSON object
  if (m.role === "assistant" && m.toolCalls && m.toolCalls.length > 0) {
    const obj = {
      role: "assistant",
      content: m.content || null,
      tool_calls: m.toolCalls.map((tc) => ({
        id: tc.id,
        type: "function",
        function: { name: tc.name, arguments: tc.arguments },
      })),
    };
    return JSON.stringify(obj, null, 2).split("\n").map((l) => `    ${l}`).join("\n") + ",";
  }
  return `    { role: "assistant", content: ${JSON.stringify(m.content)} },`;
}

// Render a single message as Python source lines (may be multi-line).
function renderMsgPy(m: SnippetMsg): string {
  if (m.role === "user" || m.role === "system") {
    return `        {"role": "${m.role}", "content": ${JSON.stringify(m.content)}},`;
  }
  if (m.role === "tool") {
    return `        ${toPyVal({ role: "tool", tool_call_id: m.tool_call_id, content: m.content }, 2)},`;
  }
  if (m.role === "assistant" && m.toolCalls && m.toolCalls.length > 0) {
    const obj = {
      role: "assistant",
      content: m.content || null,
      tool_calls: m.toolCalls.map((tc) => ({
        id: tc.id,
        type: "function",
        function: { name: tc.name, arguments: tc.arguments },
      })),
    };
    return `        ${toPyVal(obj, 2)},`;
  }
  return `        {"role": "assistant", "content": ${JSON.stringify(m.content)}},`;
}

// Responses API input items. Mirrors the translation performed by the BFF
// responses route so code snippets are self-contained and correct for tool
// round-trips: assistant tool calls → function_call items; tool results →
// function_call_output items; text turns → role items.
type ResponsesInputItem =
  | { role: "user" | "assistant"; content: string }
  | { type: "function_call"; call_id: string; name: string; arguments: string }
  | { type: "function_call_output"; call_id: string; output: string };

function resolvedResponsesItems(messages: Message[]): ResponsesInputItem[] {
  const items: ResponsesInputItem[] = [];
  const meaningful = messages.filter(hasContent);
  if (meaningful.length === 0) return [{ role: "user", content: "Your message here" }];
  for (const m of meaningful) {
    if (m.role === "user") {
      // Responses snippets are text-only (image support is Chat-mode only).
      items.push({ role: "user", content: asText(m.content) });
    } else if (m.role === "tool") {
      items.push({ type: "function_call_output", call_id: m.tool_call_id, output: m.content });
    } else {
      // assistant — text first, then one function_call per tool call
      if (m.content.trim().length > 0) items.push({ role: "assistant", content: m.content });
      for (const tc of m.toolCalls ?? []) {
        items.push({ type: "function_call", call_id: tc.id, name: tc.name, arguments: tc.arguments });
      }
    }
  }
  return items;
}

// Render a single Responses input item as a TypeScript source line.
function renderResponsesItemTS(item: ResponsesInputItem): string {
  if ("role" in item) return `    { role: "${item.role}", content: ${JSON.stringify(item.content)} },`;
  if (item.type === "function_call") {
    return `    { type: "function_call", call_id: ${JSON.stringify(item.call_id)}, name: ${JSON.stringify(item.name)}, arguments: ${JSON.stringify(item.arguments)} },`;
  }
  return `    { type: "function_call_output", call_id: ${JSON.stringify(item.call_id)}, output: ${JSON.stringify(item.output)} },`;
}

// Render a single Responses input item as a Python source line.
function renderResponsesItemPy(item: ResponsesInputItem): string {
  if ("role" in item) return `        {"role": "${item.role}", "content": ${JSON.stringify(item.content)}},`;
  if (item.type === "function_call") {
    return `        {"type": "function_call", "call_id": ${JSON.stringify(item.call_id)}, "name": ${JSON.stringify(item.name)}, "arguments": ${JSON.stringify(item.arguments)}},`;
  }
  return `        {"type": "function_call_output", "call_id": ${JSON.stringify(item.call_id)}, "output": ${JSON.stringify(item.output)}},`;
}

// Responses-shaped structured output (`text.format`). `response_format` is
// deprecated on the Responses API; json_schema fields flatten under `format`.
function responsesTextVal(p: PlaygroundCodeProps): Record<string, unknown> | undefined {
  if (!p.responseFormat) return undefined;
  if (p.responseFormat.type === "json_object") return { format: { type: "json_object" } };
  const js = p.responseFormat.json_schema;
  return {
    format: {
      type: "json_schema",
      name: js.name,
      schema: js.schema,
      ...(js.strict !== undefined && { strict: js.strict }),
    },
  };
}

// Responses-shaped function tools (name/parameters flattened, not nested under `function`).
function responsesToolsVal(p: PlaygroundCodeProps): Record<string, unknown>[] | undefined {
  if (!p.tools || p.tools.length === 0) return undefined;
  return p.tools.map((t) => ({
    type: "function",
    name: t.name,
    ...(t.description && { description: t.description }),
    parameters: t.parameters,
  }));
}

// ── TypeScript (Responses API) ────────────────────────────────────────────────

function buildTSResponses(p: PlaygroundCodeProps): string {
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";
  const { shown, omitted } = truncated(resolvedResponsesItems(p.messages), 8);

  const msgLines: string[] = shown.flatMap((item, i) => {
    const line = renderResponsesItemTS(item);
    if (omitted > 0 && i === shown.length - 1) {
      return [`    // … ${omitted} more item${omitted > 1 ? "s" : ""}`, line];
    }
    return [line];
  });

  const params: string[] = [];
  if (p.system.trim()) params.push(`  instructions: ${JSON.stringify(p.system.trim())},`);
  if (p.temperature !== "") params.push(`  temperature: ${parseFloat(p.temperature)},`);
  if (p.maxTokens !== "") params.push(`  max_output_tokens: ${parseInt(p.maxTokens, 10)},`);
  if (p.topP !== "") params.push(`  top_p: ${parseFloat(p.topP)},`);
  params.push(`  stream: ${p.streamMode},`);

  if (p.metadata && Object.keys(p.metadata).length > 0) {
    const lines = JSON.stringify(p.metadata, null, 2).split("\n");
    params.push(lines.map((l, i) => (i === 0 ? `  metadata: ${l}` : `  ${l}`)).join("\n") + ",");
  }

  // Reliability: retry + timeout apply to Responses (fallback does not).
  if (p.retries !== "") params.push(`  retry: { maxAttempts: ${parseInt(p.retries, 10)} },`);
  {
    const hasTotalMs = p.totalTimeoutSec !== "";
    const hasPerAttemptMs = p.perAttemptTimeoutSec !== "";
    if (hasTotalMs || hasPerAttemptMs) {
      const fields: string[] = [];
      if (hasTotalMs) fields.push(`    totalMs: ${Math.round(parseFloat(p.totalTimeoutSec) * 1000)},`);
      if (hasPerAttemptMs) fields.push(`    perAttemptMs: ${Math.round(parseFloat(p.perAttemptTimeoutSec) * 1000)},`);
      params.push(`  timeout: {`, ...fields, `  },`);
    }
  }

  const textVal = responsesTextVal(p);
  if (textVal) {
    const lines = JSON.stringify(textVal, null, 2).split("\n");
    params.push(lines.map((l, i) => (i === 0 ? `  text: ${l}` : `  ${l}`)).join("\n") + ",");
  }

  const toolsVal = responsesToolsVal(p);
  if (toolsVal) {
    const lines = JSON.stringify(toolsVal, null, 2).split("\n");
    params.push(lines.map((l, i) => (i === 0 ? `  tools: ${l}` : `  ${l}`)).join("\n") + ",");
    if (p.toolChoice && p.toolChoice !== "auto") params.push(`  tool_choice: ${JSON.stringify(responsesToolChoiceValue(p.toolChoice))},`);
  }

  const callName = p.streamMode ? "stream" : "response";
  const lines = [
    `import OpenAI from "openai";`,
    ``,
    `const client = new OpenAI({`,
    `  apiKey: "${key}",`,
    `  baseURL: "${base}/openai/v1",`,
    `});`,
    ``,
    `const ${callName} = await client.responses.create({`,
    `  model: "${p.model}",`,
    `  input: [`,
    ...msgLines,
    `  ],`,
    ...params,
    `});`,
  ];

  if (p.streamMode) {
    lines.push(
      ``,
      `for await (const event of ${callName}) {`,
      `  if (event.type === "response.output_text.delta") {`,
      `    process.stdout.write(event.delta);`,
      `  }`,
      `}`,
    );
  } else {
    lines.push(``, `console.log(${callName}.output_text);`);
  }

  return lines.join("\n");
}

// ── Python (Responses API) ────────────────────────────────────────────────────

function buildPythonResponses(p: PlaygroundCodeProps): string {
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";
  const { shown, omitted } = truncated(resolvedResponsesItems(p.messages), 8);

  const msgLines: string[] = shown.flatMap((item, i) => {
    const line = renderResponsesItemPy(item);
    if (omitted > 0 && i === shown.length - 1) {
      return [`        # … ${omitted} more item${omitted > 1 ? "s" : ""}`, line];
    }
    return [line];
  });

  const params: string[] = [];
  if (p.system.trim()) params.push(`    instructions=${JSON.stringify(p.system.trim())},`);
  if (p.temperature !== "") params.push(`    temperature=${parseFloat(p.temperature)},`);
  if (p.maxTokens !== "") params.push(`    max_output_tokens=${parseInt(p.maxTokens, 10)},`);
  if (p.topP !== "") params.push(`    top_p=${parseFloat(p.topP)},`);
  params.push(`    stream=${p.streamMode ? "True" : "False"},`);

  if (p.metadata && Object.keys(p.metadata).length > 0) {
    params.push(`    metadata=${toPyVal(p.metadata, 1)},`);
  }

  // Reliability: retry + timeout apply to Responses (fallback does not).
  const extraBody: Record<string, unknown> = {};
  if (p.retries !== "") extraBody.retry = { maxAttempts: parseInt(p.retries, 10) };
  {
    const hasTotalMs = p.totalTimeoutSec !== "";
    const hasPerAttemptMs = p.perAttemptTimeoutSec !== "";
    if (hasTotalMs || hasPerAttemptMs) {
      const t: Record<string, number> = {};
      if (hasTotalMs) t.totalMs = Math.round(parseFloat(p.totalTimeoutSec) * 1000);
      if (hasPerAttemptMs) t.perAttemptMs = Math.round(parseFloat(p.perAttemptTimeoutSec) * 1000);
      extraBody.timeout = t;
    }
  }
  if (Object.keys(extraBody).length > 0) params.push(`    extra_body=${toPyVal(extraBody, 1)},`);

  const textVal = responsesTextVal(p);
  if (textVal) params.push(`    text=${toPyVal(textVal, 1)},`);

  const toolsVal = responsesToolsVal(p);
  if (toolsVal) {
    params.push(`    tools=${toPyVal(toolsVal, 1)},`);
    if (p.toolChoice && p.toolChoice !== "auto") params.push(`    tool_choice=${toPyVal(responsesToolChoiceValue(p.toolChoice), 1)},`);
  }

  const callName = p.streamMode ? "stream" : "response";
  const lines = [
    `from openai import OpenAI`,
    ``,
    `client = OpenAI(`,
    `    api_key="${key}",`,
    `    base_url="${base}/openai/v1",`,
    `)`,
    ``,
    `${callName} = client.responses.create(`,
    `    model="${p.model}",`,
    `    input=[`,
    ...msgLines,
    `    ],`,
    ...params,
    `)`,
  ];

  if (p.streamMode) {
    lines.push(
      ``,
      `for event in ${callName}:`,
      `    if event.type == "response.output_text.delta":`,
      `        print(event.delta, end="", flush=True)`,
    );
  } else {
    lines.push(``, `print(${callName}.output_text)`);
  }

  return lines.join("\n");
}

// ── curl (Responses API) ──────────────────────────────────────────────────────

function buildCurlResponses(p: PlaygroundCodeProps): string {
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";

  const allItems = resolvedResponsesItems(p.messages);
  const omitted = allItems.length > 6 ? allItems.length - 6 : 0;
  const items = omitted > 0 ? allItems.slice(-6) : allItems;

  const inputItems = items.map((item): Record<string, unknown> => {
    if ("role" in item) return { role: item.role, content: item.content };
    if (item.type === "function_call") {
      return { type: "function_call", call_id: item.call_id, name: item.name, arguments: item.arguments };
    }
    return { type: "function_call_output", call_id: item.call_id, output: item.output };
  });
  const body: Record<string, unknown> = {
    model: p.model,
    // omitted > 0 note is injected as a comment in the serialised JSON below
    input: inputItems,
  };
  if (p.system.trim()) body.instructions = p.system.trim();
  if (p.temperature !== "") body.temperature = parseFloat(p.temperature);
  if (p.maxTokens !== "") body.max_output_tokens = parseInt(p.maxTokens, 10);
  if (p.topP !== "") body.top_p = parseFloat(p.topP);
  body.stream = p.streamMode;
  if (p.metadata && Object.keys(p.metadata).length > 0) body.metadata = p.metadata;
  // Reliability: retry + timeout apply to Responses (fallback does not).
  if (p.retries !== "") body.retry = { maxAttempts: parseInt(p.retries, 10) };
  {
    const hasTotalMs = p.totalTimeoutSec !== "";
    const hasPerAttemptMs = p.perAttemptTimeoutSec !== "";
    if (hasTotalMs || hasPerAttemptMs) {
      const timeout: Record<string, number> = {};
      if (hasTotalMs) timeout.totalMs = Math.round(parseFloat(p.totalTimeoutSec) * 1000);
      if (hasPerAttemptMs) timeout.perAttemptMs = Math.round(parseFloat(p.perAttemptTimeoutSec) * 1000);
      body.timeout = timeout;
    }
  }
  const textVal = responsesTextVal(p);
  if (textVal) body.text = textVal;
  const toolsVal = responsesToolsVal(p);
  if (toolsVal) {
    body.tools = toolsVal;
    if (p.toolChoice && p.toolChoice !== "auto") body.tool_choice = responsesToolChoiceValue(p.toolChoice);
  }

  let json = JSON.stringify(body, null, 2)
    .split("\n")
    .map((line, i) => (i === 0 ? line : `    ${line}`))
    .join("\n");

  // Inject a truncation note directly after the opening bracket of "input"
  // so readers know earlier messages were omitted (curl can't hold comments).
  if (omitted > 0) {
    json = json.replace(
      `"input": [`,
      `"input": [  /* … ${omitted} earlier item${omitted > 1 ? "s" : ""} omitted */`,
    );
  }

  return [
    `curl ${base}/openai/v1/responses \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Authorization: Bearer ${key}" \\`,
    `  -d '${json}'`,
  ].join("\n");
}

// ── TypeScript ────────────────────────────────────────────────────────────────

function buildTS(p: PlaygroundCodeProps): string {
  if (p.apiMode === "responses") return buildTSResponses(p);
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";
  const { shown, omitted } = truncated(resolvedMsgs(p.system, p.messages), 8);

  const msgLines: string[] = shown.flatMap((m, i) => {
    const lines = renderMsgTS(m).split("\n");
    if (omitted > 0 && i === shown.length - 1) {
      return [`    // … ${omitted} more message${omitted > 1 ? "s" : ""}`, ...lines];
    }
    return lines;
  });

  const params: string[] = [];
  if (p.temperature !== "")
    params.push(`  temperature: ${parseFloat(p.temperature)},`);
  if (p.maxTokens !== "")
    params.push(`  max_tokens: ${parseInt(p.maxTokens, 10)},`);
  if (p.topP !== "") params.push(`  top_p: ${parseFloat(p.topP)},`);

  params.push(`  stream: ${p.streamMode},`);
  if (p.streamMode)
    params.push(`  stream_options: { include_usage: true },`);

  // Reliability params
  if (p.retries !== "")
    params.push(`  retry: { maxAttempts: ${parseInt(p.retries, 10)} },`);

  const hasTotalMs = p.totalTimeoutSec !== "";
  const hasPerAttemptMs = p.perAttemptTimeoutSec !== "";
  if (hasTotalMs || hasPerAttemptMs) {
    const fields: string[] = [];
    if (hasTotalMs)
      fields.push(`    totalMs: ${Math.round(parseFloat(p.totalTimeoutSec) * 1000)},`);
    if (hasPerAttemptMs)
      fields.push(`    perAttemptMs: ${Math.round(parseFloat(p.perAttemptTimeoutSec) * 1000)},`);
    params.push(`  timeout: {`, ...fields, `  },`);
  }

  const validFallbacks = p.fallbackTargets.filter((t) => t.model.trim().length > 0);
  if (validFallbacks.length > 0) {
    const targetLines = validFallbacks.map(
      (t) => `      { provider: "${t.provider}", model: "${t.model.trim()}" },`,
    );
    params.push(`  fallback: {`, `    enabled: true,`, `    targets: [`, ...targetLines, `    ],`, `  },`);
  }

  if (p.routing) {
    const taskLine = p.routing.task ? [`    task: ${JSON.stringify(p.routing.task)},`] : [];
    params.push(`  routing: {`, `    goal: ${JSON.stringify(p.routing.goal)},`, ...taskLine, `  },`);
  }

  if (p.providerOptions) {
    const lines = JSON.stringify(p.providerOptions, null, 2).split("\n");
    const rendered = lines
      .map((line, i) => (i === 0 ? `  provider_options: ${line}` : `  ${line}`))
      .join("\n");
    params.push(`${rendered},`);
  }

  if (p.metadata && Object.keys(p.metadata).length > 0) {
    const lines = JSON.stringify(p.metadata, null, 2).split("\n");
    const rendered = lines
      .map((line, i) => (i === 0 ? `  metadata: ${line}` : `  ${line}`))
      .join("\n");
    params.push(`${rendered},`);
  }

  if (p.responseFormat) {
    const lines = JSON.stringify(p.responseFormat, null, 2).split("\n");
    const rendered = lines
      .map((line, i) => (i === 0 ? `  response_format: ${line}` : `  ${line}`))
      .join("\n");
    params.push(`${rendered},`);
  }

  if (p.tools && p.tools.length > 0) {
    const toolsVal = p.tools.map((t) => ({
      type: "function",
      function: { name: t.name, ...(t.description && { description: t.description }), parameters: t.parameters },
    }));
    const lines = JSON.stringify(toolsVal, null, 2).split("\n");
    const rendered = lines
      .map((line, i) => (i === 0 ? `  tools: ${line}` : `  ${line}`))
      .join("\n");
    params.push(`${rendered},`);
    if (p.toolChoice && p.toolChoice !== "auto") {
      params.push(`  tool_choice: ${JSON.stringify(p.toolChoice)},`);
    }
  }

  const callName = p.streamMode ? "stream" : "response";
  const lines = [
    `import OpenAI from "openai";`,
    ``,
    `const client = new OpenAI({`,
    `  apiKey: "${key}",`,
    `  baseURL: "${base}/openai/v1",`,
    `});`,
    ``,
    `const ${callName} = await client.chat.completions.create({`,
    `  model: "${p.model}",`,
    `  messages: [`,
    ...msgLines,
    `  ],`,
    ...params,
    `});`,
  ];

  if (p.streamMode) {
    lines.push(``, `for await (const chunk of ${callName}) {`, `  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");`, `}`);
  } else {
    lines.push(``, `console.log(${callName}.choices[0]?.message?.content);`);
  }

  return lines.join("\n");
}

// ── Python ────────────────────────────────────────────────────────────────────

function buildPython(p: PlaygroundCodeProps): string {
  if (p.apiMode === "responses") return buildPythonResponses(p);
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";
  const { shown, omitted } = truncated(resolvedMsgs(p.system, p.messages), 8);

  const msgLines: string[] = shown.flatMap((m, i) => {
    const lines = renderMsgPy(m).split("\n");
    if (omitted > 0 && i === shown.length - 1) {
      return [`        # … ${omitted} more message${omitted > 1 ? "s" : ""}`, ...lines];
    }
    return lines;
  });

  const params: string[] = [];
  if (p.temperature !== "")
    params.push(`    temperature=${parseFloat(p.temperature)},`);
  if (p.maxTokens !== "")
    params.push(`    max_tokens=${parseInt(p.maxTokens, 10)},`);
  if (p.topP !== "") params.push(`    top_p=${parseFloat(p.topP)},`);

  params.push(`    stream=${p.streamMode ? "True" : "False"},`);

  // Collect all gateway/provider extra fields into one extra_body dict.
  const extraBody: Record<string, unknown> = {};

  if (p.retries !== "")
    extraBody.retry = { maxAttempts: parseInt(p.retries, 10) };

  const hasTotalMs = p.totalTimeoutSec !== "";
  const hasPerAttemptMs = p.perAttemptTimeoutSec !== "";
  if (hasTotalMs || hasPerAttemptMs) {
    const t: Record<string, number> = {};
    if (hasTotalMs) t.totalMs = Math.round(parseFloat(p.totalTimeoutSec) * 1000);
    if (hasPerAttemptMs) t.perAttemptMs = Math.round(parseFloat(p.perAttemptTimeoutSec) * 1000);
    extraBody.timeout = t;
  }

  const validFallbacks = p.fallbackTargets.filter((t) => t.model.trim().length > 0);
  if (validFallbacks.length > 0) {
    extraBody.fallback = {
      enabled: true,
      targets: validFallbacks.map((t) => ({ provider: t.provider, model: t.model.trim() })),
    };
  }

  if (p.routing) {
    extraBody.routing = { goal: p.routing.goal, ...(p.routing.task && { task: p.routing.task }) };
  }
  if (p.providerOptions) extraBody.provider_options = p.providerOptions;
  if (p.metadata && Object.keys(p.metadata).length > 0) extraBody.metadata = p.metadata;

  if (Object.keys(extraBody).length > 0)
    params.push(`    extra_body=${toPyVal(extraBody, 1)},`);

  if (p.responseFormat)
    params.push(`    response_format=${toPyVal(p.responseFormat, 1)},`);

  if (p.tools && p.tools.length > 0) {
    const toolsVal = p.tools.map((t) => ({
      type: "function",
      function: { name: t.name, ...(t.description && { description: t.description }), parameters: t.parameters },
    }));
    params.push(`    tools=${toPyVal(toolsVal, 1)},`);
    if (p.toolChoice && p.toolChoice !== "auto") {
      params.push(`    tool_choice=${toPyVal(p.toolChoice, 1)},`);
    }
  }

  const callName = p.streamMode ? "stream" : "response";
  const lines = [
    `from openai import OpenAI`,
    ``,
    `client = OpenAI(`,
    `    api_key="${key}",`,
    `    base_url="${base}/openai/v1",`,
    `)`,
    ``,
    `${callName} = client.chat.completions.create(`,
    `    model="${p.model}",`,
    `    messages=[`,
    ...msgLines,
    `    ],`,
    ...params,
    `)`,
  ];

  if (p.streamMode) {
    lines.push(``, `for chunk in ${callName}:`, `    print(chunk.choices[0].delta.content or "", end="", flush=True)`);
  } else {
    lines.push(``, `print(${callName}.choices[0].message.content)`);
  }

  return lines.join("\n");
}

// ── curl ──────────────────────────────────────────────────────────────────────

function buildCurl(p: PlaygroundCodeProps): string {
  if (p.apiMode === "responses") return buildCurlResponses(p);
  const key = "YOUR_API_KEY";
  const base = p.gatewayUrl || "https://your-gateway.com";

  // curl is for quick testing — cap at last 6 messages to keep it readable.
  const allMsgs = resolvedMsgs(p.system, p.messages);
  const msgs = allMsgs.length > 6 ? allMsgs.slice(-6) : allMsgs;

  const body: Record<string, unknown> = { model: p.model, messages: msgs.map(toApiObj) };
  if (p.temperature !== "") body.temperature = parseFloat(p.temperature);
  if (p.maxTokens !== "") body.max_tokens = parseInt(p.maxTokens, 10);
  if (p.topP !== "") body.top_p = parseFloat(p.topP);

  body.stream = p.streamMode;

  if (p.retries !== "")
    body.retry = { maxAttempts: parseInt(p.retries, 10) };

  const hasTotalMs = p.totalTimeoutSec !== "";
  const hasPerAttemptMs = p.perAttemptTimeoutSec !== "";
  if (hasTotalMs || hasPerAttemptMs) {
    const timeout: Record<string, number> = {};
    if (hasTotalMs)
      timeout.totalMs = Math.round(parseFloat(p.totalTimeoutSec) * 1000);
    if (hasPerAttemptMs)
      timeout.perAttemptMs = Math.round(parseFloat(p.perAttemptTimeoutSec) * 1000);
    body.timeout = timeout;
  }

  const validFallbacks = p.fallbackTargets.filter((t) => t.model.trim().length > 0);
  if (validFallbacks.length > 0) {
    body.fallback = {
      enabled: true,
      targets: validFallbacks.map((t) => ({ provider: t.provider, model: t.model.trim() })),
    };
  }

  if (p.routing) {
    body.routing = { goal: p.routing.goal, ...(p.routing.task && { task: p.routing.task }) };
  }
  if (p.providerOptions) body.provider_options = p.providerOptions;
  if (p.metadata && Object.keys(p.metadata).length > 0) body.metadata = p.metadata;
  if (p.responseFormat) body.response_format = p.responseFormat;

  if (p.tools && p.tools.length > 0) {
    body.tools = p.tools.map((t) => ({
      type: "function",
      function: { name: t.name, ...(t.description && { description: t.description }), parameters: t.parameters },
    }));
    if (p.toolChoice && p.toolChoice !== "auto") body.tool_choice = p.toolChoice;
  }

  const json = JSON.stringify(body, null, 2)
    .split("\n")
    .map((line, i) => (i === 0 ? line : `    ${line}`))
    .join("\n");

  return [
    `curl ${base}/openai/v1/chat/completions \\`,
    `  -H "Content-Type: application/json" \\`,
    `  -H "Authorization: Bearer ${key}" \\`,
    `  -d '${json}'`,
  ].join("\n");
}
