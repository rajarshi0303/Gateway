"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Send, Shield, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { inviteUser } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

const ROLE_DETAILS = {
  member: {
    icon: UserRound,
    label: "Member",
    description:
      "Playground and request logs. Cannot change gateway configuration.",
  },
  admin: {
    icon: Shield,
    label: "Admin",
    description:
      "Full access to keys, routing, guardrails, cost governance, and team.",
  },
} as const;

type InviteRole = keyof typeof ROLE_DETAILS;

export function InviteForm() {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    inviteUser,
    INITIAL_STATE,
  );
  const [selectedRole, setSelectedRole] = useState<InviteRole>("member");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      formRef.current?.reset();
      setSelectedRole("member");
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const roleDetail = ROLE_DETAILS[selectedRole];
  const RoleIcon = roleDetail.icon;

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex flex-1 flex-col gap-1.5">
          <label
            htmlFor="invite-email"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Email address
          </label>
          <Input
            id="invite-email"
            name="email"
            type="email"
            required
            autoComplete="off"
            placeholder="teammate@company.com"
            className="h-9"
          />
        </div>
        <div className="flex w-full flex-col gap-1.5 sm:w-44">
          <label
            htmlFor="invite-role"
            className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Role
          </label>
          <Select
            name="role"
            value={selectedRole}
            onValueChange={(value) => setSelectedRole(value as InviteRole)}
          >
            <SelectTrigger id="invite-role" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          type="submit"
          disabled={isPending}
          className="h-9 gap-1.5 sm:w-auto"
        >
          <Send className="size-3.5" />
          {isPending ? "Sending…" : "Send invite"}
        </Button>
      </div>

      <div
        className={cn(
          "flex items-start gap-3 rounded-lg border px-3.5 py-3 transition-colors",
          selectedRole === "admin"
            ? "border-violet-200/70 bg-violet-50/50 dark:border-violet-800/40 dark:bg-violet-950/20"
            : "border-border/60 bg-muted/20",
        )}
      >
        <div
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg border",
            selectedRole === "admin"
              ? "border-violet-200/70 bg-violet-100 text-violet-700 dark:border-violet-800/50 dark:bg-violet-950/50 dark:text-violet-300"
              : "border-border/60 bg-background text-muted-foreground",
          )}
        >
          <RoleIcon className="size-3.5" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">
            {roleDetail.label} permissions
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {roleDetail.description}
          </p>
        </div>
      </div>
    </form>
  );
}
