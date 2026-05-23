"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createOrganization,
  type OnboardingActionState,
} from "../actions";

export default function CreateOrganizationForm() {
  const [state, formAction, isPending] = useActionState<
    OnboardingActionState,
    FormData
  >(createOrganization, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Organization name</Label>
        <Input
          id="name"
          name="name"
          type="text"
          autoComplete="organization"
          minLength={3}
          maxLength={50}
          required
          disabled={isPending}
        />
      </div>

      {state?.error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Creating..." : "Create organization"}
      </Button>
    </form>
  );
}
