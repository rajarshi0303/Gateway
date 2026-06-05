"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Plus, RefreshCw } from "lucide-react";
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
  PROVIDER_LABELS,
  type ProviderName,
} from "@/lib/validations/provider-keys";
import { saveProviderKey } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

const KEY_HINT: Record<ProviderName, string> = {
  openai: "sk-…",
  anthropic: "sk-ant-…",
};

// One dialog, scoped to a single provider. Rendered inside each provider card,
// so the provider is fixed (carried in a hidden field) rather than chosen from
// a dropdown. `mode` switches the trigger and copy between first-time connect
// and replacing an existing key.
export function ConnectKeyDialog({
  provider,
  mode,
}: {
  provider: ProviderName;
  mode: "connect" | "replace";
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

  const label = PROVIDER_LABELS[provider];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {mode === "connect" ? (
          <Button size="sm">
            <Plus className="size-4" />
            Connect
          </Button>
        ) : (
          <Button size="sm" variant="outline">
            <RefreshCw className="size-3.5" />
            Replace
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {mode === "replace" ? `Replace ${label} key` : `Connect ${label}`}
          </DialogTitle>
          <DialogDescription>
            Paste your {label} API key. It&apos;s encrypted before storage and
            never shown again.{" "}
            {mode === "replace"
              ? "Saving will replace the existing key for this provider."
              : null}
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="flex flex-col gap-4">
          <input type="hidden" name="provider" value={provider} />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={`apiKey-${provider}`}
              className="text-sm font-medium text-foreground"
            >
              API key
            </label>
            <input
              id={`apiKey-${provider}`}
              name="apiKey"
              type="password"
              required
              autoComplete="off"
              spellCheck={false}
              placeholder={KEY_HINT[provider]}
              className="h-9 rounded-md border border-input bg-background px-3 font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring"
            />
            <p className="text-xs text-muted-foreground">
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
              {isPending
                ? "Saving…"
                : mode === "replace"
                  ? "Replace key"
                  : "Connect"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
