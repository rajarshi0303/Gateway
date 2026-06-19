// Pure helpers + constants shared across the playground (chat) and compare
// clients and the extracted settings/request modules. No React, no JSX.

import type {
  ApiMessage,
  Attachment,
  ContentPart,
  Message,
  ToolChoice,
  ToolDef,
} from "./types";

// Extract the rendered text from a (possibly multimodal) user content value.
export function contentText(content: string | ContentPart[]): string {
  if (typeof content === "string") return content;
  return content
    .filter((p): p is { type: "text"; text: string } => p.type === "text")
    .map((p) => p.text)
    .join("\n");
}

// Extract image URLs from a (possibly multimodal) user content value.
export function contentImages(content: string | ContentPart[]): string[] {
  if (typeof content === "string") return [];
  return content
    .filter((p): p is { type: "image_url"; image_url: { url: string } } => p.type === "image_url")
    .map((p) => p.image_url.url);
}

// Client-side attachment validation. Matches both providers' documented image
// support and stays well under the backend's 25MB JSON limit after base64.
export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS = 5;

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

// A forced tool_choice may reference a tool that was renamed or removed; fall
// back to "auto" so the request doesn't fail upstream.
export function sanitizeToolChoice(choice: ToolChoice, toolDefs: ToolDef[]): ToolChoice {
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
export function buildUserContent(text: string, staged: Attachment[]): string | ContentPart[] {
  if (staged.length === 0) return text;
  return [
    ...(text.length > 0 ? [{ type: "text" as const, text }] : []),
    ...staged.map((a) => ({ type: "image_url" as const, image_url: { url: a.url } })),
  ];
}

export function toApiMessages(msgs: Message[]): ApiMessage[] {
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

export function modelProvider(modelId: string): "openai" | "anthropic" | null {
  if (modelId.startsWith("claude-")) return "anthropic";
  if (
    modelId.startsWith("gpt-") ||
    modelId.startsWith("o1") ||
    modelId.startsWith("o3") ||
    modelId.startsWith("o4") ||
    modelId === "auto"
  )
    return "openai";
  return null;
}

export function buildProviderOptions(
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

export async function readError(res: Response): Promise<string> {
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

export function formatArguments(args: string): string {
  try {
    return JSON.stringify(JSON.parse(args), null, 2);
  } catch {
    return args;
  }
}

export function validateJsonField(value: string): "valid" | "invalid" | "plain" {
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

// ── Tool presets ──────────────────────────────────────────────────────────────

export const TOOL_PRESETS: { label: string; tool: ToolDef }[] = [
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

export const EXAMPLE_PROMPTS: { label: string; description: string; prompt: string }[] = [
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
