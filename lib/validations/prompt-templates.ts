import { z } from "zod";

// ── Playground settings snapshot ─────────────────────────────────────────────
// Mirrors the persistent settings state in
// app/dashboard/playground/playground-client.tsx (lines ~425-473). Conversation
// state and pure UI disclosure toggles are intentionally excluded.
//
// Every field has a default so a partial or legacy stored blob reads back safely
// (the playground always writes a full snapshot; defaults are a safety net).

const providerIdSchema = z.enum(["openai", "anthropic"]);

const fallbackTargetSchema = z.object({
  provider: providerIdSchema,
  model: z.string(),
});

const toolDefSchema = z.object({
  name: z.string(),
  description: z.string(),
  parametersText: z.string(),
});

const toolChoiceSchema = z.union([
  z.enum(["auto", "required", "none"]),
  z.object({
    type: z.literal("function"),
    function: z.object({ name: z.string() }),
  }),
]);

const metadataTagSchema = z.object({
  key: z.string(),
  value: z.string(),
});

export const playgroundSettingsSchema = z.object({
  // Core
  model: z.string().default("gpt-4o-mini"),
  // Intelligent routing (Chat Completions, model "auto" only). Goal is a fixed
  // set — kept in sync with playgroundChatSchema.routing.goal so a restored
  // template can never produce a value the chat route would 400 on.
  routingGoal: z.enum(["balanced", "cheapest", "fastest", "best_quality"]).default("balanced"),
  routingTask: z.string().max(200).default(""),
  // Compare page: the set of models run side-by-side. Ignored by the
  // single-model playground; persisted so templates restore a comparison.
  compareModels: z.array(z.string()).default(["gpt-4o-mini", "claude-haiku-4-5-20251001"]),
  system: z.string().default(""),
  temperature: z.string().default(""),
  maxTokens: z.string().default(""),
  topP: z.string().default(""),
  // Reliability
  retries: z.string().default(""),
  totalTimeoutSec: z.string().default(""),
  perAttemptTimeoutSec: z.string().default(""),
  fallbackTargets: z.array(fallbackTargetSchema).default([]),
  // Response format / structured outputs
  responseFormatMode: z.enum(["off", "json_object", "json_schema"]).default("off"),
  jsonSchemaName: z.string().default("response"),
  jsonSchemaText: z.string().default(""),
  // Tool calling
  tools: z.array(toolDefSchema).default([]),
  toolChoice: toolChoiceSchema.default("auto"),
  // Provider-specific (Anthropic)
  extendedThinking: z.boolean().default(false),
  thinkingBudget: z.string().default("5000"),
  topK: z.string().default(""),
  serviceTier: z.string().default(""),
  // Metadata tags
  metadataTags: z.array(metadataTagSchema).default([]),
  // API mode / streaming
  apiMode: z.enum(["chat", "responses"]).default("chat"),
  streamMode: z.boolean().default(true),
});

export type PlaygroundSettings = z.infer<typeof playgroundSettingsSchema>;

// ── Template CRUD input schemas ──────────────────────────────────────────────
export const templateNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required.")
  .max(64, "Name is too long.");

export const createTemplateSchema = z.object({
  name: templateNameSchema,
  settings: playgroundSettingsSchema,
});

export const updateTemplateSchema = z.object({
  id: z.string().uuid(),
  name: templateNameSchema,
  settings: playgroundSettingsSchema,
});

export const deleteTemplateSchema = z.object({
  id: z.string().uuid(),
});
