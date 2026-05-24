"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateProfile } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

type Props = {
  firstName: string;
  lastName: string;
  username: string;
};

export function ProfileForm({ firstName, lastName, username }: Props) {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    updateProfile,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.success) toast.success(state.success);
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="profile-first-name"
            className="text-sm font-medium text-black dark:text-zinc-50"
          >
            First name
          </label>
          <input
            id="profile-first-name"
            name="firstName"
            type="text"
            required
            defaultValue={firstName}
            autoComplete="given-name"
            className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm text-black outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="profile-last-name"
            className="text-sm font-medium text-black dark:text-zinc-50"
          >
            Last name
          </label>
          <input
            id="profile-last-name"
            name="lastName"
            type="text"
            required
            defaultValue={lastName}
            autoComplete="family-name"
            className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm text-black outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="profile-username"
          className="text-sm font-medium text-black dark:text-zinc-50"
        >
          Username
        </label>
        <input
          id="profile-username"
          name="username"
          type="text"
          required
          defaultValue={username}
          autoComplete="username"
          className="h-9 rounded-md border border-zinc-200 bg-white px-3 text-sm text-black outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600"
        />
      </div>
      <div>
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
