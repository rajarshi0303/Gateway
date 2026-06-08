import { z } from "zod";
import { PLAYGROUND_MODELS } from "@/app/dashboard/playground/models";

const modelIds = PLAYGROUND_MODELS.map((m) => m.id) as [string, ...string[]];

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(32000),
});

const providerIdSchema = z.enum(["openai", "anthropic", "google"]);

export const playgroundChatSchema = z.object({
  model: z.enum(modelIds),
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
});

export type PlaygroundChatInput = z.infer<typeof playgroundChatSchema>;
export type ChatMessage = z.infer<typeof chatMessageSchema>;
