import { z } from "zod";

// User content parts (vision). Text passes through; `image_url` carries either
// a base64 data URL or an http(s) URL — the gateway forwards both to OpenAI and
// translates them to Anthropic image blocks. The url cap (~13.6M chars ≈ 10MB
// of base64) keeps a single image well under the backend's 25MB JSON limit.
const textContentPartSchema = z.object({
  type: z.literal("text"),
  text: z.string().min(1).max(32000),
});
const imageContentPartSchema = z.object({
  type: z.literal("image_url"),
  image_url: z.object({
    url: z.string().min(1).max(13_600_000),
    detail: z.enum(["auto", "low", "high"]).optional(),
  }),
});
export const userContentSchema = z.union([
  z.string().min(1).max(32000),
  z
    .array(z.discriminatedUnion("type", [textContentPartSchema, imageContentPartSchema]))
    .min(1)
    .max(11), // up to 1 text part + 10 images
]);

export const chatMessageSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("user"),
    content: userContentSchema,
  }),
  z.object({
    role: z.literal("assistant"),
    content: z.string().max(32000).nullable(),
    tool_calls: z
      .array(
        z.object({
          id: z.string().min(1).max(128),
          type: z.literal("function"),
          function: z.object({
            name: z.string().min(1).max(64),
            arguments: z.string().max(65536),
          }),
        }),
      )
      .optional(),
  }),
  z.object({
    role: z.literal("tool"),
    tool_call_id: z.string().min(1).max(128),
    content: z.string().max(32000),
  }),
]);

const providerIdSchema = z.enum(["openai", "anthropic"]);

// Shared tool / structured-output shapes. Clients always send the
// Chat-Completions-shaped form; the Responses route translates them to the
// Responses API shapes (flattened tools + `text.format`). Defined once so the
// chat and responses schemas stay in sync.
export const toolsSchema = z
  .array(
    z.object({
      type: z.literal("function"),
      function: z.object({
        name: z.string().min(1).max(64),
        description: z.string().max(512).optional(),
        parameters: z.record(z.string(), z.unknown()).optional(),
      }),
    }),
  )
  .max(16);

export const toolChoiceSchema = z.union([
  z.enum(["auto", "required", "none"]),
  z.object({
    type: z.literal("function"),
    function: z.object({ name: z.string() }),
  }),
]);

export const responseFormatSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("json_object") }),
  z.object({
    type: z.literal("json_schema"),
    json_schema: z.object({
      name: z.string().min(1).max(64),
      schema: z.record(z.string(), z.unknown()),
      strict: z.boolean().optional(),
    }),
  }),
]);

// Gateway-layer reliability controls (stripped by the proxy before upstream).
// retry + timeout apply to both chat and responses; fallback is chat-only
// (no other provider exposes a Responses API, so a fallback target can't serve it).
export const retrySchema = z.object({
  maxAttempts: z.number().int().min(1).max(5),
});

export const timeoutSchema = z.object({
  totalMs: z.number().int().min(1000).max(600000).optional(),
  perAttemptMs: z.number().int().min(1000).max(600000).optional(),
});

export const playgroundChatSchema = z.object({
  // Any non-empty model ID is accepted — the gateway validates provider support.
  model: z.string().min(1).max(200),
  system: z.string().max(8000).optional(),
  messages: z.array(chatMessageSchema).min(1).max(50),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().min(1).max(16384).optional(),
  topP: z.number().min(0).max(1).optional(),
  // Gateway-layer reliability controls — stripped by the proxy before upstream.
  fallback: z
    .object({
      enabled: z.boolean().optional(),
      targets: z
        .array(
          z.object({
            provider: providerIdSchema,
            model: z.string().min(1).max(200),
          }),
        )
        .max(5)
        .optional(),
    })
    .optional(),
  retry: retrySchema.optional(),
  timeout: timeoutSchema.optional(),
  stream: z.boolean().optional(),
  // Arbitrary string tags forwarded to the gateway and stored on the request log.
  metadata: z.record(z.string(), z.string()).optional(),
  providerOptions: z
    .object({
      anthropic: z
        .object({
          thinking: z
            .object({
              type: z.enum(["enabled", "disabled"]),
              budget_tokens: z.number().int().min(1024).max(32000).optional(),
            })
            .optional(),
          top_k: z.number().int().min(1).max(2048).optional(),
          service_tier: z.enum(["on-demand", "dedicated"]).optional(),
        })
        .optional(),
    })
    .optional(),
  tools: toolsSchema.optional(),
  tool_choice: toolChoiceSchema.optional(),
  responseFormat: responseFormatSchema.optional(),
  // Intelligent routing envelope (model "auto"). Stripped by the proxy before
  // upstream; drives provider/model resolution in the routing engine.
  routing: z
    .object({
      goal: z.enum(["cheapest", "fastest", "best_quality", "balanced"]).optional(),
      task: z.string().max(200).optional(),
    })
    .optional(),
});

export type PlaygroundChatInput = z.infer<typeof playgroundChatSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;

// ── Responses API ─────────────────────────────────────────────────────────────
// Accepts the same Chat-shaped message turns as chat mode (incl. assistant
// `tool_calls` and `tool` results) so tool round-trips work; the responses
// route translates them into Responses `input[]` items (`function_call` /
// `function_call_output`). Tools / structured outputs reuse the shared
// Chat-shaped schemas and are translated to the Responses shapes by the route.
export const playgroundResponsesSchema = z.object({
  model:        z.string().min(1).max(200),
  system:       z.string().max(8000).optional(),     // forwarded as `instructions`
  messages:     z.array(chatMessageSchema).min(1).max(50),
  temperature:  z.number().min(0).max(2).optional(),
  maxTokens:    z.number().int().min(1).max(16384).optional(),  // forwarded as `max_output_tokens`
  topP:         z.number().min(0).max(1).optional(),
  stream:       z.boolean().optional(),
  metadata:     z.record(z.string(), z.string()).optional(),
  tools:        toolsSchema.optional(),
  tool_choice:  toolChoiceSchema.optional(),
  responseFormat: responseFormatSchema.optional(),
  // Reliability: retry + timeout apply to Responses; fallback does not.
  retry:        retrySchema.optional(),
  timeout:      timeoutSchema.optional(),
});

export type PlaygroundResponsesInput = z.infer<typeof playgroundResponsesSchema>;
