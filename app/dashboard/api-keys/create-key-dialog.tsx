"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Check,
  Copy,
  KeyRound,
  Plus,
  TriangleAlert,
} from "lucide-react";
import { DASHBOARD_HEADER_ACTION_BUTTON_CLASS } from "@/components/dashboard/filter-toolbar-primitives";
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
import { cn } from "@/lib/utils";
import { createApiKey } from "./actions";

type CreatedKey = {
  id: string;
  name: string;
  key: string;
};

export function CreateKeyDialog() {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<CreatedKey | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    setOpen(next);
    if (!next) {
      setCreated(null);
      setCopied(false);
    }
  }

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await createApiKey(formData);
      if (result.ok) {
        setCreated({
          id: result.key.id,
          name: result.key.name,
          key: result.key.key,
        });
      } else {
        toast.error(result.error);
      }
    });
  }

  async function copyKey() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Couldn't copy to clipboard. Select and copy manually.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className={DASHBOARD_HEADER_ACTION_BUTTON_CLASS}>
          <Plus className="size-3.5" />
          Create key
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {created ? (
          <>
            <DialogHeader>
              <div className="mb-1 flex size-10 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
                <KeyRound className="size-5" />
              </div>
              <DialogTitle>Save your API key</DialogTitle>
              <DialogDescription>
                This is the only time we&apos;ll show the full key. Copy it
                now and store it somewhere safe — you won&apos;t be able to
                see it again.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-foreground">
                {created.name}
              </label>
              <div className="flex items-stretch gap-2">
                <input
                  readOnly
                  value={created.key}
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-10 flex-1 rounded-lg border border-input bg-muted/50 px-3 font-mono text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={copyKey}
                  className="shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="size-4 text-emerald-500" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-4" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
              <div className="mt-1 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  Store this in a secrets manager or{" "}
                  <code className="font-mono">.env</code> file. Once you close
                  this dialog, the full key cannot be retrieved.
                </span>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                I&apos;ve saved it
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <div className="mb-1 flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-brand-subtle/60 text-brand-strong">
                <KeyRound className="size-5" />
              </div>
              <DialogTitle>Create API key</DialogTitle>
              <DialogDescription>
                Give the key a descriptive name so you can identify it later
                (e.g. &quot;production-backend&quot; or &quot;ci-deploy&quot;).
              </DialogDescription>
            </DialogHeader>
            <form action={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="api-key-name"
                  className="text-sm font-medium text-foreground"
                >
                  Name
                </label>
                <input
                  id="api-key-name"
                  name="name"
                  type="text"
                  required
                  maxLength={64}
                  autoComplete="off"
                  placeholder="production-backend"
                  className={cn(
                    "h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground",
                    "outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                />
                <p className="text-[11px] text-muted-foreground">
                  Keys are prefixed with{" "}
                  <code className="font-mono">ag_live_</code> and scoped to
                  your organization.
                </p>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleOpenChange(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending}>
                  {isPending ? "Creating…" : "Create key"}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
