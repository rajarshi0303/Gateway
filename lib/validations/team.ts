import { z } from "zod";

export const teamRoleSchema = z.enum(["admin", "member"]);
export type TeamRole = z.infer<typeof teamRoleSchema>;

export const inviteUserSchema = z.object({
  email: z.email(),
  role: teamRoleSchema,
});

export const updateMemberRoleSchema = z.object({
  targetUserId: z.string().min(1),
  role: teamRoleSchema,
});

export const removeMemberSchema = z.object({
  targetUserId: z.string().min(1),
});

export const revokeInvitationSchema = z.object({
  invitationId: z.string().min(1),
});
