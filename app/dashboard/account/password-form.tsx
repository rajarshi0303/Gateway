"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { changePassword, setPassword } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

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
    <form ref={formRef} action={formAction} className="flex flex-col gap-3">
      <div
        className={
          hasPassword
            ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
            : "grid grid-cols-1 gap-3"
        }
      >
        {hasPassword && (
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="current-password"
              className="text-sm font-medium text-black dark:text-zinc-50"
            >
              Current password
            </label>
            <input
              id="current-password"
              name="currentPassword"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm text-black outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600"
            />
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="new-password"
            className="text-sm font-medium text-black dark:text-zinc-50"
          >
            {hasPassword ? "New password" : "Password"}
          </label>
          <input
            id="new-password"
            name="newPassword"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm text-black outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600"
          />
        </div>
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {hasPassword
          ? "Changing your password will sign you out of every other active session."
          : "Setting a password lets you sign in with email instead of your social account."}
      </p>
      <div>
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
