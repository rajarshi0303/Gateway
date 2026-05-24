import { z } from "zod";

export const createApiKeySchema = z.object({
  name: z.string().trim().min(1, "Name is required.").max(64, "Name is too long."),
});

export const revokeApiKeySchema = z.object({
  id: z.string().uuid(),
});
