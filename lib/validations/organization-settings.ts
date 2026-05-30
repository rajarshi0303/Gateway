import { z } from "zod";

export const updateOrgSettingsSchema = z.object({
  log_payloads: z.boolean(),
});

export type UpdateOrgSettings = z.infer<typeof updateOrgSettingsSchema>;
