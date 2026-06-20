"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Check,
  Copy,
  KeyRound,
  MoreHorizontal,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { revokeApiKey } from "./actions";
import { CreateKeyDialog } from "./create-key-dialog";

export type ApiKeyRow = {
  id: string;
  name: string;
  keyPrefix: string;
  last4: string;
  createdAt: string;
  lastUsedAt: string | null;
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

function timeAgo(iso: string | null): string {
  if (!iso) return "Never used";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const ms = Date.now() - d.getTime();
  if (ms < 60_000) return "just now";
  if (ms < 3_600_000) return `${Math.floor(ms / 60_000)}m ago`;
  if (ms < 86_400_000) return `${Math.floor(ms / 3_600_000)}h ago`;
  const days = Math.floor(ms / 86_400_000);
  if (days < 30) return `${days}d ago`;
  return formatDate(iso);
}

function KeyStatusBadge({ lastUsedAt }: { lastUsedAt: string | null }) {
  const used = lastUsedAt != null && !Number.isNaN(new Date(lastUsedAt).getTime());
  const recent =
    used &&
    Date.now() - new Date(lastUsedAt).getTime() <= 7 * 86_400_000;

  if (recent) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-400">
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
        </span>
        Active
      </span>
    );
  }

  if (used) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        <span className="size-1.5 rounded-full bg-muted-foreground/50" />
        Idle
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-amber-200/80 bg-amber-50/80 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400">
      <span className="size-1.5 rounded-full bg-amber-500/70" />
      Unused
    </span>
  );
}

function CopyKeyPreview({ prefix, last4 }: { prefix: string; last4: string }) {
  const [copied, setCopied] = useState(false);
  const preview = `${prefix}…${last4}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(preview);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy to clipboard.");
    }
  }

  return (
    <div className="group/preview flex items-center gap-1.5">
      <code className="rounded-md border border-border/50 bg-muted/40 px-2.5 py-1 font-mono text-xs text-muted-foreground">
        {preview}
      </code>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleCopy}
        className="size-7 opacity-0 transition-opacity group-hover/preview:opacity-100 focus-visible:opacity-100"
        aria-label="Copy key preview"
      >
        {copied ? (
          <Check className="size-3 text-emerald-500" />
        ) : (
          <Copy className="size-3 text-muted-foreground" />
        )}
      </Button>
    </div>
  );
}

function KeyRowActions({ row }: { row: ApiKeyRow }) {
  const [revokeOpen, setRevokeOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            aria-label={`Actions for ${row.name}`}
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => setRevokeOpen(true)}
          >
            <Trash2 className="size-3.5" />
            Revoke key
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {revokeOpen ? (
        <RevokeKeyDialogControlled
          row={row}
          open={revokeOpen}
          onOpenChange={setRevokeOpen}
        />
      ) : null}
    </>
  );
}

function RevokeKeyDialogControlled({
  row,
  open,
  onOpenChange,
}: {
  row: ApiKeyRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await revokeApiKey(row.id);
      if (result.ok) {
        toast.success("API key revoked.");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Revoke &quot;{row.name}&quot;?</DialogTitle>
          <DialogDescription>
            Any app using{" "}
            <code className="font-mono text-xs">
              {row.keyPrefix}…{row.last4}
            </code>{" "}
            will immediately fail with a 401. This cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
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
            {isPending ? "Revoking…" : "Revoke key"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ApiKeysTable({ rows }: { rows: ApiKeyRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-dashed border-border/70 bg-card/50 px-6 py-16 text-center shadow-sm">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,oklch(0.97_0.04_85/25%),transparent_70%)] dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,oklch(0.28_0.06_55/20%),transparent_70%)]" />
        <div className="relative flex flex-col items-center gap-4">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-border/60 bg-linear-to-br from-muted/80 to-muted/40 text-muted-foreground shadow-sm">
            <KeyRound className="size-7" />
          </div>
          <div className="flex max-w-sm flex-col gap-1.5">
            <p className="text-sm font-semibold text-foreground">
              No API keys yet
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Create your first{" "}
              <code className="font-mono text-xs">ag_live_</code> key to start
              calling the gateway from your apps.
            </p>
          </div>
          <CreateKeyDialog />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="hidden border-b border-border/50 bg-muted/20 px-5 py-2.5 sm:block">
        <p className="text-[11px] text-muted-foreground">
          Full secrets are shown once at creation. Only prefix and last four
          digits are stored for display.
        </p>
      </div>
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 hover:bg-transparent">
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Name
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Key
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Status
            </TableHead>
            <TableHead className="hidden h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:table-cell">
              Created
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Last used
            </TableHead>
            <TableHead className="h-10 w-12 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              className="group border-border/60 transition-colors hover:bg-muted/25"
            >
              <TableCell className="py-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-linear-to-br from-muted/60 to-muted/30 text-muted-foreground transition-colors group-hover:border-brand-border/40 group-hover:text-brand-strong">
                    <KeyRound className="size-4" />
                  </div>
                  <span className="font-medium text-foreground">{row.name}</span>
                </div>
              </TableCell>
              <TableCell>
                <CopyKeyPreview prefix={row.keyPrefix} last4={row.last4} />
              </TableCell>
              <TableCell>
                <KeyStatusBadge lastUsedAt={row.lastUsedAt} />
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                {formatDate(row.createdAt)}
              </TableCell>
              <TableCell>
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    row.lastUsedAt
                      ? "text-foreground"
                      : "text-muted-foreground",
                  )}
                  title={
                    row.lastUsedAt
                      ? new Date(row.lastUsedAt).toLocaleString()
                      : undefined
                  }
                >
                  {timeAgo(row.lastUsedAt)}
                </span>
              </TableCell>
              <TableCell className="text-right">
                <KeyRowActions row={row} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
