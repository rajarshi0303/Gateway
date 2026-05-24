import { z } from "zod";

export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  username: z
    .string()
    .trim()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/, "Letters, numbers, hyphen or underscore only."),
});

export const emailIdSchema = z.object({
  emailAddressId: z.string().min(1),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(8),
    newPassword: z.string().min(8).max(72),
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must be different from current password.",
    path: ["newPassword"],
  });

export const setPasswordSchema = z.object({
  newPassword: z.string().min(8).max(72),
});

export const deleteAccountSchema = z.object({
  confirm: z.string().min(1),
});
