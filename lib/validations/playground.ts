import { z } from "zod";

export const chatMessageSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("user"),
    content: z.string().min(1).max(32000),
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
  retry: z
    .object({
      maxAttempts: z.number().int().min(1).max(5),
    })
    .optional(),
  timeout: z
    .object({
      totalMs: z.number().int().min(1000).max(600000).optional(),
      perAttemptMs: z.number().int().min(1000).max(600000).optional(),
    })
    .optional(),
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
  tools: z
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
    .max(16)
    .optional(),
  tool_choice: z
    .union([
      z.enum(["auto", "required", "none"]),
      z.object({
        type: z.literal("function"),
        function: z.object({ name: z.string() }),
      }),
    ])
    .optional(),
  responseFormat: z
    .discriminatedUnion("type", [
      z.object({ type: z.literal("json_object") }),
      z.object({
        type: z.literal("json_schema"),
        json_schema: z.object({
          name: z.string().min(1).max(64),
          schema: z.record(z.string(), z.unknown()),
          strict: z.boolean().optional(),
        }),
      }),
    ])
    .optional(),
});

export type PlaygroundChatInput = z.infer<typeof playgroundChatSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;

// ── Responses API ─────────────────────────────────────────────────────────────
// User/assistant turns only — tool calls in Responses mode are out of scope.
const responsesMessageSchema = z.discriminatedUnion("role", [
  z.object({ role: z.literal("user"), content: z.string().min(1).max(32000) }),
  z.object({ role: z.literal("assistant"), content: z.string().max(32000).nullable() }),
]);

export const playgroundResponsesSchema = z.object({
  model:       z.string().min(1).max(200),
  system:      z.string().max(8000).optional(),     // forwarded as `instructions`
  messages:    z.array(responsesMessageSchema).min(1).max(50),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens:   z.number().int().min(1).max(16384).optional(),  // forwarded as `max_output_tokens`
  topP:        z.number().min(0).max(1).optional(),
  stream:      z.boolean().optional(),
  metadata:    z.record(z.string(), z.string()).optional(),
});

export type PlaygroundResponsesInput = z.infer<typeof playgroundResponsesSchema>;
