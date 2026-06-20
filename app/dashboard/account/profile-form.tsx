"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { updateProfile } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

type Props = {
  firstName: string;
  lastName: string;
  username: string;
};

const labelClassName = "text-sm font-medium text-foreground";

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
    <form action={formAction} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="profile-first-name" className={labelClassName}>
            First name
          </label>
          <Input
            id="profile-first-name"
            name="firstName"
            type="text"
            required
            defaultValue={firstName}
            autoComplete="given-name"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="profile-last-name" className={labelClassName}>
            Last name
          </label>
          <Input
            id="profile-last-name"
            name="lastName"
            type="text"
            required
            defaultValue={lastName}
            autoComplete="family-name"
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="profile-username" className={labelClassName}>
          Username
        </label>
        <Input
          id="profile-username"
          name="username"
          type="text"
          required
          defaultValue={username}
          autoComplete="username"
        />
        <p className="text-xs text-muted-foreground">
          Used for mentions and your public profile identifier.
        </p>
      </div>

      <Separator className="bg-border/60" />

      <div className="flex justify-end">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
