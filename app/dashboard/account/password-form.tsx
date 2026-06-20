"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { changePassword, setPassword } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

const labelClassName = "text-sm font-medium text-foreground";

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const action = hasPassword ? changePassword : setPassword;
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    action,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      formRef.current?.reset();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-5">
      <div
        className={
          hasPassword
            ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
            : "grid grid-cols-1 gap-4"
        }
      >
        {hasPassword && (
          <div className="flex flex-col gap-2">
            <label htmlFor="current-password" className={labelClassName}>
              Current password
            </label>
            <Input
              id="current-password"
              name="currentPassword"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
            />
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label htmlFor="new-password" className={labelClassName}>
            {hasPassword ? "New password" : "Password"}
          </label>
          <Input
            id="new-password"
            name="newPassword"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
          />
        </div>
      </div>

      <p className="rounded-lg border border-border/60 bg-muted/25 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
        {hasPassword
          ? "Changing your password will sign you out of every other active session."
          : "Setting a password lets you sign in with email instead of your social account."}
      </p>

      <Separator className="bg-border/60" />

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {hasPassword
            ? isPending
              ? "Updating…"
              : "Update password"
            : isPending
              ? "Setting…"
              : "Set password"}
        </Button>
      </div>
    </form>
  );
}
