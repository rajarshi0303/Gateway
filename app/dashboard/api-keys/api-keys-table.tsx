"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { KeyRound, Trash2 } from "lucide-react";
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

function LastUsed({ iso }: { iso: string | null }) {
  const used = iso != null && !Number.isNaN(new Date(iso).getTime());
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={cn(
          "size-1.5 rounded-full",
          used ? "bg-emerald-500" : "bg-muted-foreground/30",
        )}
      />
      <span
        className={cn(
          "text-xs",
          used ? "text-foreground" : "text-muted-foreground",
        )}
      >
        {timeAgo(iso)}
      </span>
    </span>
  );
}

function RevokeKeyDialog({ row }: { row: ApiKeyRow }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await revokeApiKey(row.id);
      if (result.ok) {
        toast.success("API key revoked.");
        setOpen(false);
      } else {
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
          Revoke
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Revoke &quot;{row.name}&quot;?</DialogTitle>
          <DialogDescription>
            Any app using this key will immediately fail. This cannot be
            undone.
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
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl border border-border/60 bg-muted/50 text-muted-foreground">
          <KeyRound className="size-6" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-foreground">
            No API keys yet
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Create your first key to start calling the gateway from your apps.
          </p>
        </div>
        <CreateKeyDialog />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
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
              Created
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Last used
            </TableHead>
            <TableHead className="h-10 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow
              key={row.id}
              className="border-border/60 transition-colors hover:bg-muted/30"
            >
              <TableCell className="py-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
                    <KeyRound className="size-4" />
                  </div>
                  <span className="font-medium text-foreground">
                    {row.name}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <code className="rounded-md bg-muted/50 px-2 py-1 font-mono text-xs text-muted-foreground">
                  {row.keyPrefix}…{row.last4}
                </code>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {formatDate(row.createdAt)}
              </TableCell>
              <TableCell>
                <LastUsed iso={row.lastUsedAt} />
              </TableCell>
              <TableCell className="text-right">
                <RevokeKeyDialog row={row} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
