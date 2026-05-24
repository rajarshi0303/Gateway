"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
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
import {
  PROVIDER_LABELS,
  type ProviderName,
} from "@/lib/validations/provider-keys";
import { removeProviderKey } from "./actions";
import { INITIAL_STATE } from "./action-state";

export type ProviderKeyRow = {
  id: string;
  provider: ProviderName;
  keyPreview: string;
  createdAt: string;
  updatedAt: string;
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

function RemoveKeyDialog({ row }: { row: ProviderKeyRow }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    const formData = new FormData();
    formData.set("provider", row.provider);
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
        <Button variant="outline" size="sm">
          Remove
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {PROVIDER_LABELS[row.provider]} key?</DialogTitle>
          <DialogDescription>
            Requests using {PROVIDER_LABELS[row.provider]} models will fail
            until you add a new key. This cannot be undone.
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

export function ProviderKeysTable({ rows }: { rows: ProviderKeyRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-zinc-200 px-4 py-10 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        No provider keys yet. Add one to start making requests.
      </div>
    );
  }

  return (
    <div className="rounded-md border border-zinc-200 dark:border-zinc-800">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Provider</TableHead>
            <TableHead>Key</TableHead>
            <TableHead>Added</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="font-medium text-black dark:text-zinc-50">
                {PROVIDER_LABELS[row.provider]}
              </TableCell>
              <TableCell className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                {row.keyPreview}
              </TableCell>
              <TableCell>{formatDate(row.createdAt)}</TableCell>
              <TableCell>{formatDate(row.updatedAt)}</TableCell>
              <TableCell className="text-right">
                <RemoveKeyDialog row={row} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
