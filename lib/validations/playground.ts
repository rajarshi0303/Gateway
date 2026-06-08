import { z } from "zod";
import { PLAYGROUND_MODELS } from "@/app/dashboard/playground/models";

const modelIds = PLAYGROUND_MODELS.map((m) => m.id) as [string, ...string[]];

export const playgroundChatSchema = z.object({
  model: z.enum(modelIds),
  system: z.string().max(8000).optional(),
  prompt: z.string().min(1, "Message is required").max(32000),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().int().min(1).max(16384).optional(),
  topP: z.number().min(0).max(1).optional(),
});

export type PlaygroundChatInput = z.infer<typeof playgroundChatSchema>;
