"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowUpRight,
  Asterisk,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { cn } from "@/lib/utils";
import { saveProviderKey } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

const KEY_HINT: Record<ProviderName, string> = {
  openai: "sk-…",
  anthropic: "sk-ant-…",
};

const PROVIDER_LINKS: Record<ProviderName, { href: string; label: string }> = {
  openai: {
    href: "https://platform.openai.com/api-keys",
    label: "OpenAI dashboard",
  },
  anthropic: {
    href: "https://console.anthropic.com/settings/keys",
    label: "Anthropic console",
  },
};

const PROVIDER_DIALOG_META: Record<
  ProviderName,
  { icon: typeof Sparkles; avatar: string }
> = {
  openai: {
    icon: Sparkles,
    avatar: "from-emerald-500 to-teal-600",
  },
  anthropic: {
    icon: Asterisk,
    avatar: "from-orange-500 to-amber-600",
  },
};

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
  const meta = PROVIDER_DIALOG_META[provider];
  const Icon = meta.icon;
  const providerLink = PROVIDER_LINKS[provider];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {mode === "connect" ? (
          <Button size="sm" className="shadow-sm">
            <Plus className="size-4" />
            Connect {label}
          </Button>
        ) : (
          <Button size="sm" variant="outline">
            <RefreshCw className="size-3.5" />
            Replace key
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className={cn("h-1 w-full bg-linear-to-r", meta.avatar)} />

        <div className="flex flex-col gap-5 p-6">
          <DialogHeader className="gap-3 text-left">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-sm",
                  meta.avatar,
                )}
              >
                <Icon className="size-4" strokeWidth={2.25} />
              </div>
              <div>
                <DialogTitle>
                  {mode === "replace"
                    ? `Replace ${label} key`
                    : `Connect ${label}`}
                </DialogTitle>
                <DialogDescription className="mt-1">
                  Paste your API key below. It&apos;s encrypted before storage
                  and never shown again.
                </DialogDescription>
              </div>
            </div>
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
              <Input
                id={`apiKey-${provider}`}
                name="apiKey"
                type="password"
                required
                autoComplete="off"
                spellCheck={false}
                placeholder={KEY_HINT[provider]}
                className="h-10 font-mono"
              />
              <p className="text-xs text-muted-foreground">
                Only the first 3 and last 4 characters are stored for preview.
              </p>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2.5">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {mode === "replace"
                  ? "Saving will replace the existing encrypted key for this provider."
                  : "Your key is encrypted with AES-256-GCM and scoped to your organization."}
              </p>
            </div>

            <DialogFooter className="flex-col gap-2 sm:flex-col sm:space-x-0">
              <div className="flex w-full gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setOpen(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" className="flex-1" disabled={isPending}>
                  {isPending
                    ? "Saving…"
                    : mode === "replace"
                      ? "Replace key"
                      : "Connect provider"}
                </Button>
              </div>
              <Link
                href={providerLink.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                Get a key from {providerLink.label}
                <ArrowUpRight className="size-3" />
              </Link>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
