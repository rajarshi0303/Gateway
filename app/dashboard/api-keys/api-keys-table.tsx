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
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import {
  GovernanceDataRow,
  GovernanceDataTable,
  GovernanceStatusPill,
  GovernanceTimeCell,
  GovernanceTypeIcon,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "../cost-governance/governance-table-primitives";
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

function keyStatus(lastUsedAt: string | null): {
  label: string;
  tone: "success" | "warning" | "neutral";
} {
  const used =
    lastUsedAt != null && !Number.isNaN(new Date(lastUsedAt).getTime());
  const recent =
    used &&
    Date.now() - new Date(lastUsedAt).getTime() <= 7 * 86_400_000;

  if (recent) return { label: "Active", tone: "success" };
  if (used) return { label: "Idle", tone: "neutral" };
  return { label: "Unused", tone: "warning" };
}

function NameCell({ name }: { name: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/40 text-[11px] font-semibold text-muted-foreground">
        {name.slice(0, 1).toUpperCase()}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {name}
          </span>
          <span className="rounded-full border border-border/60 bg-muted/30 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Key
          </span>
        </div>
      </div>
    </div>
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
      <code className="font-mono text-sm text-foreground">{preview}</code>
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

function LastUsedCell({ lastUsedAt }: { lastUsedAt: string | null }) {
  if (!lastUsedAt || Number.isNaN(new Date(lastUsedAt).getTime())) {
    return <span className="text-sm text-muted-foreground">Never used</span>;
  }

  return <GovernanceTimeCell iso={lastUsedAt} />;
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
    <div className="flex flex-col gap-3">
      <p className="hidden px-1 text-[11px] text-muted-foreground sm:block">
        Full secrets are shown once at creation. Only prefix and last four digits
        are stored for display.
      </p>

      <GovernanceDataTable
        isEmpty={false}
        emptyMessage="No API keys yet."
        head={
          <>
            <TableHead className={governanceTableHeadClass}>Type</TableHead>
            <TableHead className={governanceTableHeadClass}>Time</TableHead>
            <TableHead className={governanceTableHeadClass}>Name</TableHead>
            <TableHead className={governanceTableHeadClass}>Key</TableHead>
            <TableHead className={governanceTableHeadClass}>Status</TableHead>
            <TableHead className={cn(governanceTableHeadClass, "hidden md:table-cell")}>
              Last used
            </TableHead>
            <TableHead className={governanceTableHeadClass}>
              <span className="sr-only">Actions</span>
            </TableHead>
          </>
        }
      >
        {rows.map((row) => {
          const status = keyStatus(row.lastUsedAt);

          return (
            <GovernanceDataRow key={row.id} className="group">
              <TableCell className={governanceTableCellClass}>
                <GovernanceTypeIcon icon={KeyRound} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <GovernanceTimeCell iso={row.createdAt} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <NameCell name={row.name} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <CopyKeyPreview prefix={row.keyPrefix} last4={row.last4} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <GovernanceStatusPill
                  label={status.label}
                  tone={status.tone}
                />
              </TableCell>
              <TableCell
                className={cn(
                  governanceTableCellClass,
                  "hidden md:table-cell",
                )}
              >
                <LastUsedCell lastUsedAt={row.lastUsedAt} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <KeyRowActions row={row} />
              </TableCell>
            </GovernanceDataRow>
          );
        })}
      </GovernanceDataTable>
    </div>
  );
}
