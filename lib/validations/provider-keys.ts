import { z } from "zod";

export const providerNameSchema = z.enum(["openai", "anthropic"]);
export type ProviderName = z.infer<typeof providerNameSchema>;

export const saveProviderKeySchema = z.object({
  provider: providerNameSchema,
  apiKey: z.string().min(20, "API key looks too short."),
});

export const deleteProviderKeySchema = z.object({
  provider: providerNameSchema,
});

export const PROVIDER_LABELS: Record<ProviderName, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};
