"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  Hash,
  MoreHorizontal,
  Tag,
  Trash2,
  Workflow,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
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

const PROVIDER_STYLES: Record<string, string> = {
  openai:
    "border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-400",
  anthropic:
    "border-amber-200/80 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400",
};

function describeCondition(c: RoutingRuleRow["condition"]): string {
  const op = OPERATOR_LABEL[c.operator] ?? c.operator;
  return `${c.field} ${op} ${c.value}`;
}

function RuleStatusBadge({ enabled }: { enabled: boolean }) {
  if (enabled) {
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

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-muted/40 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
      <span className="size-1.5 rounded-full bg-muted-foreground/50" />
      Disabled
    </span>
  );
}

function ConditionFieldBadge({
  field,
}: {
  field: RoutingRuleRow["condition"]["field"];
}) {
  const isTask = field === "task";
  const Icon = isTask ? Tag : Hash;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        isTask
          ? "border-violet-200/80 bg-violet-50 text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-400"
          : "border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-400",
      )}
    >
      <Icon className="size-2.5" />
      {field}
    </span>
  );
}

function DeleteRuleDialogControlled({
  row,
  open,
  onOpenChange,
}: {
  row: RoutingRuleRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteRoutingRule(row.id);
      if (result.ok) {
        toast.success("Routing rule deleted.");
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
            {isPending ? "Deleting…" : "Delete rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RuleRowActions({ row }: { row: RoutingRuleRow }) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            aria-label="Rule actions"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-3.5" />
            Delete rule
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {deleteOpen ? (
        <DeleteRuleDialogControlled
          row={row}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
        />
      ) : null}
    </>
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
      <div className="relative overflow-hidden rounded-xl border border-dashed border-border/70 bg-card/50 px-6 py-16 text-center shadow-sm">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,oklch(0.97_0.04_85/25%),transparent_70%)] dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,oklch(0.28_0.06_55/20%),transparent_70%)]" />
        <div className="relative flex flex-col items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-border/60 bg-muted/50 text-muted-foreground shadow-sm">
            <Workflow className="size-6" />
          </div>
          <div className="flex max-w-md flex-col gap-1.5">
            <p className="text-sm font-semibold text-foreground">
              No routing rules configured
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Without rules,{" "}
              <code className="font-mono text-xs">model: &quot;auto&quot;</code>{" "}
              requests fall back to the request&apos;s routing goal, or the
              balanced default.
            </p>
          </div>
          <CreateRuleDialog catalog={catalog} />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 bg-muted/20 hover:bg-muted/20">
            <TableHead className="h-10 w-16 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Order
            </TableHead>
            <TableHead className="h-10 w-20 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Priority
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Condition
            </TableHead>
            <TableHead className="h-10 w-10 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <span className="sr-only">Route</span>
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Destination
            </TableHead>
            <TableHead className="h-10 w-28 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Status
            </TableHead>
            <TableHead className="h-10 w-14 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow
              key={row.id}
              className={cn(
                "border-border/60 transition-colors hover:bg-muted/30",
                !row.enabled && "opacity-70",
              )}
            >
              <TableCell className="py-3">
                <span className="inline-flex size-6 items-center justify-center rounded-md border border-border/60 bg-muted/40 font-mono text-[11px] font-semibold tabular-nums text-muted-foreground">
                  {index + 1}
                </span>
              </TableCell>
              <TableCell className="py-3 font-mono text-sm tabular-nums text-foreground/80">
                {row.priority}
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-1.5">
                  <ConditionFieldBadge field={row.condition.field} />
                  <code className="w-fit rounded-md border border-border/50 bg-muted/40 px-2 py-1 font-mono text-xs text-foreground/90">
                    {describeCondition(row.condition)}
                  </code>
                </div>
              </TableCell>
              <TableCell className="text-center">
                <ArrowRight className="mx-auto size-4 text-muted-foreground/60" />
              </TableCell>
              <TableCell>
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-xs font-medium text-foreground">
                    {row.action.model}
                  </span>
                  {row.action.provider ? (
                    <span
                      className={cn(
                        "w-fit rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                        PROVIDER_STYLES[row.action.provider] ??
                          "border-border/70 bg-muted/50 text-muted-foreground",
                      )}
                    >
                      {row.action.provider}
                    </span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>
                <RuleStatusBadge enabled={row.enabled} />
              </TableCell>
              <TableCell className="text-right">
                <RuleRowActions row={row} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
