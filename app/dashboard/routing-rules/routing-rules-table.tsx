"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { deleteRoutingRule } from "./actions";
import { CreateRuleDialog, type CatalogModel } from "./create-rule-dialog";

export type RoutingRuleRow = {
  id: string;
  enabled: boolean;
  priority: number;
  condition: { field: string; operator: string; value: string | number };
  action: { model: string; provider?: "openai" | "anthropic" };
};

const OPERATOR_LABEL: Record<string, string> = {
  eq: "=",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
};

function describeCondition(c: RoutingRuleRow["condition"]): string {
  const op = OPERATOR_LABEL[c.operator] ?? c.operator;
  return `${c.field} ${op} ${c.value}`;
}

function DeleteRuleDialog({ row }: { row: RoutingRuleRow }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteRoutingRule(row.id);
      if (result.ok) {
        toast.success("Routing rule deleted.");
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
          Delete
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this routing rule?</DialogTitle>
          <DialogDescription>
            <span className="font-mono">{describeCondition(row.condition)}</span>{" "}
            → <span className="font-mono">{row.action.model}</span>. New{" "}
            <code>model: &quot;auto&quot;</code> requests will no longer match it.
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
            {isPending ? "Deleting…" : "Delete rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RoutingRulesTable({
  rows,
  catalog,
}: {
  rows: RoutingRuleRow[];
  catalog: CatalogModel[];
}) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl border border-border/60 bg-muted/50 text-muted-foreground">
          <Workflow className="size-6" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold text-foreground">
            No routing rules yet
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Without rules, <code>model: &quot;auto&quot;</code> requests fall back
            to the request&apos;s routing goal, or the balanced default.
          </p>
        </div>
        <CreateRuleDialog catalog={catalog} />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 hover:bg-transparent">
            <TableHead className="h-10 w-20 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Priority
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              If (condition)
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Then route to
            </TableHead>
            <TableHead className="h-10 w-28 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Status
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
              <TableCell className="py-3 font-mono text-sm tabular-nums text-foreground/80">
                {row.priority}
              </TableCell>
              <TableCell>
                <code className="rounded-md bg-muted/50 px-2 py-1 font-mono text-xs text-foreground/90">
                  {describeCondition(row.condition)}
                </code>
              </TableCell>
              <TableCell>
                <span className="font-medium text-foreground">
                  {row.action.model}
                </span>
                {row.action.provider ? (
                  <span className="ml-2 text-xs text-muted-foreground">
                    {row.action.provider}
                  </span>
                ) : null}
              </TableCell>
              <TableCell>
                <Badge variant={row.enabled ? "default" : "secondary"}>
                  {row.enabled ? "Enabled" : "Disabled"}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <DeleteRuleDialog row={row} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
