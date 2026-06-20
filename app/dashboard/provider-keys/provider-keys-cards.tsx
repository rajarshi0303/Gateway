"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Asterisk,
  Calendar,
  Lock,
  Sparkles,
  Trash2,
} from "lucide-react";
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
import { ProviderUsageSparkline } from "./provider-usage-sparkline";
import { TestConnectionButton } from "./test-connection-button";
import type { ProviderUsageSummary } from "./provider-usage-types";

export type ProviderKeyRow = {
  id: string;
  provider: ProviderName;
  keyPreview: string;
  createdAt: string;
  updatedAt: string;
};

type ProviderMeta = {
  blurb: string;
  models: string[];
  icon: typeof Sparkles;
  avatar: string;
  accent: string;
  ring: string;
  glow: string;
  sparklineStroke: string;
  sparklineFill: string;
};

const PROVIDER_META: Record<ProviderName, ProviderMeta> = {
  openai: {
    blurb: "GPT-4o, GPT-4.1, and o-series reasoning models.",
    models: ["gpt-4o", "o4-mini", "gpt-4.1", "o3"],
    icon: Sparkles,
    avatar: "from-emerald-500 to-teal-600",
    accent: "border-emerald-200/60 dark:border-emerald-800/40",
    ring: "ring-emerald-500/20",
    glow: "from-emerald-500/8 via-transparent to-teal-500/5",
    sparklineStroke: "text-emerald-600 dark:text-emerald-400",
    sparklineFill: "text-emerald-500",
  },
  anthropic: {
    blurb: "Claude Opus, Sonnet, and Haiku models.",
    models: ["claude-opus", "claude-sonnet", "claude-haiku"],
    icon: Asterisk,
    avatar: "from-orange-500 to-amber-600",
    accent: "border-orange-200/60 dark:border-orange-800/40",
    ring: "ring-orange-500/20",
    glow: "from-orange-500/8 via-transparent to-amber-500/5",
    sparklineStroke: "text-orange-600 dark:text-orange-400",
    sparklineFill: "text-orange-500",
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
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
        Connected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border/70 bg-muted/30 px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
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

function ModelPills({ models }: { models: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {models.map((model) => (
        <span
          key={model}
          className="rounded-md border border-border/50 bg-muted/40 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
        >
          {model}
        </span>
      ))}
    </div>
  );
}

function ProviderKeyCard({
  provider,
  row,
  usage,
  monthLabel,
}: {
  provider: ProviderName;
  row: ProviderKeyRow | null;
  usage: ProviderUsageSummary;
  monthLabel: string;
}) {
  const meta = PROVIDER_META[provider];
  const Icon = meta.icon;
  const connected = row !== null;
  const label = PROVIDER_LABELS[provider];

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all duration-200 hover:shadow-md",
        connected
          ? cn("border-border/60 ring-1", meta.ring)
          : "border-dashed border-border/70 bg-card/50",
      )}
    >
      {/* Top accent */}
      <div
        className={cn(
          "h-1 w-full",
          connected
            ? cn("bg-linear-to-r", meta.avatar)
            : "bg-linear-to-r from-muted/80 to-muted/40",
        )}
      />

      {/* Ambient glow on connected cards */}
      {connected ? (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 bg-linear-to-br opacity-60",
            meta.glow,
          )}
        />
      ) : null}

      <div className="relative flex flex-1 flex-col gap-4 p-5">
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
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">
                {label}
              </span>
              <span className="text-xs text-muted-foreground">{meta.blurb}</span>
            </div>
          </div>
          <StatusBadge connected={connected} />
        </div>

        {connected ? (
          <div className="flex flex-col gap-3">
            <div
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2.5",
                meta.accent,
              )}
            >
              <div className="flex min-w-0 items-center gap-2">
                <Lock className="size-3 shrink-0 text-muted-foreground" />
                <code className="truncate font-mono text-xs text-foreground">
                  {row.keyPreview}
                </code>
              </div>
              <span className="shrink-0 rounded-md bg-background/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Encrypted
              </span>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
              <Calendar className="size-3 shrink-0" />
              <span>Added {formatDate(row.createdAt)}</span>
              <span className="size-1 rounded-full bg-border" />
              <span>Updated {formatDate(row.updatedAt)}</span>
            </div>

            <ProviderUsageSparkline
              series={usage.series}
              totalRequests={usage.totalRequests}
              totalCost={usage.totalCost}
              monthLabel={monthLabel}
              strokeClass={meta.sparklineStroke}
              fillClass={meta.sparklineFill}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Connect your {label} API key to route these models through the
              gateway.
            </p>
            <ModelPills models={meta.models} />
          </div>
        )}

        <div
          className={cn(
            "mt-auto flex flex-wrap items-center gap-2 border-t border-border/50 pt-4",
            connected ? "justify-between" : "justify-end",
          )}
        >
          {connected ? (
            <>
              <RemoveKeyDialog provider={provider} />
              <div className="flex flex-wrap items-center gap-2">
                <TestConnectionButton provider={provider} />
                <ConnectKeyDialog provider={provider} mode="replace" />
              </div>
            </>
          ) : (
            <ConnectKeyDialog provider={provider} mode="connect" />
          )}
        </div>
      </div>
    </div>
  );
}

export function ProviderKeysCards({
  providers,
  usageByProvider,
  monthLabel,
}: {
  providers: { provider: ProviderName; row: ProviderKeyRow | null }[];
  usageByProvider: Record<ProviderName, ProviderUsageSummary>;
  monthLabel: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {providers.map((p) => (
        <ProviderKeyCard
          key={p.provider}
          provider={p.provider}
          row={p.row}
          usage={usageByProvider[p.provider]}
          monthLabel={monthLabel}
        />
      ))}
    </div>
  );
}
