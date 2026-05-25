"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PROVIDER_LABELS,
  type ProviderName,
} from "@/lib/validations/provider-keys";
import { saveProviderKey } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

const ALL_PROVIDERS: ProviderName[] = ["openai", "anthropic"];

export function AddKeyDialog({
  existingProviders,
}: {
  existingProviders: ProviderName[];
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    saveProviderKey,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      formRef.current?.reset();
      setOpen(false);
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const existing = new Set(existingProviders);
  const defaultProvider =
    ALL_PROVIDERS.find((p) => !existing.has(p)) ?? ALL_PROVIDERS[0];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-4" />
          Add key
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add provider key</DialogTitle>
          <DialogDescription>
            Paste your API key. It is encrypted before storage and never shown
            again. Saving a key for a provider that already has one will
            replace it.
          </DialogDescription>
        </DialogHeader>
        <form
          ref={formRef}
          action={formAction}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="provider"
              className="text-sm font-medium text-black dark:text-zinc-50"
            >
              Provider
            </label>
            <Select name="provider" defaultValue={defaultProvider}>
              <SelectTrigger id="provider" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ALL_PROVIDERS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {PROVIDER_LABELS[p]}
                    {existing.has(p) ? " (replace existing)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="apiKey"
              className="text-sm font-medium text-black dark:text-zinc-50"
            >
              API key
            </label>
            <input
              id="apiKey"
              name="apiKey"
              type="password"
              required
              autoComplete="off"
              spellCheck={false}
              placeholder="sk-..."
              className="h-9 rounded-md border border-zinc-200 bg-white px-3 font-mono text-sm text-black outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50 dark:placeholder:text-zinc-600"
            />
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              We&apos;ll only show the first 3 and last 4 characters after
              saving.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : "Save key"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
