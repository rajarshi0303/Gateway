"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Asterisk, Sparkles, Trash2 } from "lucide-react";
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
import { cn } from "@/lib/utils";
import { ConnectKeyDialog } from "./add-key-form";
import { removeProviderKey } from "./actions";
import { INITIAL_STATE } from "./action-state";

export type ProviderKeyRow = {
  id: string;
  provider: ProviderName;
  keyPreview: string;
  createdAt: string;
  updatedAt: string;
};

type ProviderMeta = {
  blurb: string;
  models: string;
  icon: typeof Sparkles;
  avatar: string; // gradient classes for the brand avatar
};

// Per-provider presentation. Each provider gets a distinct gradient avatar and
// a glyph that nods to its brand mark (an asterisk for Anthropic) without
// reproducing a trademarked logo.
const PROVIDER_META: Record<ProviderName, ProviderMeta> = {
  openai: {
    blurb: "GPT-4o, GPT-4.1, and o-series reasoning models.",
    models: "gpt-4o · o4-mini · gpt-4.1",
    icon: Sparkles,
    avatar: "from-emerald-500 to-teal-600",
  },
  anthropic: {
    blurb: "Claude Opus, Sonnet, and Haiku models.",
    models: "claude-opus · sonnet · haiku",
    icon: Asterisk,
    avatar: "from-orange-500 to-amber-600",
  },
};

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StatusBadge({ connected }: { connected: boolean }) {
  if (connected) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
        Connected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
      <span className="size-1.5 rounded-full bg-muted-foreground/40" />
      Not connected
    </span>
  );
}

function RemoveKeyDialog({ provider }: { provider: ProviderName }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const label = PROVIDER_LABELS[provider];

  function handleConfirm() {
    const formData = new FormData();
    formData.set("provider", provider);
    startTransition(async () => {
      const result = await removeProviderKey(INITIAL_STATE, formData);
      if (result.success) {
        toast.success(result.success);
        setOpen(false);
      } else if (result.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
          Remove
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {label} key?</DialogTitle>
          <DialogDescription>
            Requests using {label} models will fail until you add a new key.
            This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Removing…" : "Remove key"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ProviderKeyCard({
  provider,
  row,
}: {
  provider: ProviderName;
  row: ProviderKeyRow | null;
}) {
  const meta = PROVIDER_META[provider];
  const Icon = meta.icon;
  const connected = row !== null;
  const label = PROVIDER_LABELS[provider];

  return (
    <div className="group relative flex flex-col gap-4 overflow-hidden rounded-xl border border-border/60 bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
      {/* Header: brand avatar + name, status on the right */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-br text-white shadow-sm ring-1 ring-black/5",
              meta.avatar,
            )}
          >
            <Icon className="size-5" strokeWidth={2.25} />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">
              {label}
            </span>
            <span className="text-xs text-muted-foreground">{meta.blurb}</span>
          </div>
        </div>
        <StatusBadge connected={connected} />
      </div>

      {/* Body */}
      {connected ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-muted/40 px-3 py-2">
            <code className="truncate font-mono text-xs text-foreground">
              {row.keyPreview}
            </code>
            <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Encrypted
            </span>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span>Added {formatDate(row.createdAt)}</span>
            <span className="size-1 rounded-full bg-border" />
            <span>Updated {formatDate(row.updatedAt)}</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            Connect your {label} key to route these models through the gateway.
          </p>
          <code className="w-fit rounded-md bg-muted/50 px-2 py-1 font-mono text-[11px] text-muted-foreground">
            {meta.models}
          </code>
        </div>
      )}

      {/* Footer actions */}
      <div
        className={cn(
          "mt-auto flex items-center gap-2 pt-1",
          connected ? "justify-between" : "justify-end",
        )}
      >
        {connected ? (
          <>
            <RemoveKeyDialog provider={provider} />
            <ConnectKeyDialog provider={provider} mode="replace" />
          </>
        ) : (
          <ConnectKeyDialog provider={provider} mode="connect" />
        )}
      </div>
    </div>
  );
}

export function ProviderKeysCards({
  providers,
}: {
  providers: { provider: ProviderName; row: ProviderKeyRow | null }[];
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {providers.map((p) => (
        <ProviderKeyCard key={p.provider} provider={p.provider} row={p.row} />
      ))}
    </div>
  );
}
