"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Hash,
  MoreHorizontal,
  Tag,
  Trash2,
  Workflow,
  type LucideIcon,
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
import { deleteRoutingRule } from "./actions";
import { CreateRuleDialog, type CatalogModel } from "./create-rule-dialog";

export type RoutingRuleRow = {
  id: string;
  enabled: boolean;
  priority: number;
  condition: { field: string; operator: string; value: string | number };
  action: { model: string; provider?: "openai" | "anthropic" };
  created_at?: string;
  updated_at?: string;
};

const OPERATOR_LABEL: Record<string, string> = {
  eq: "=",
  gt: ">",
  gte: "≥",
  lt: "<",
  lte: "≤",
};

const FIELD_META: Record<
  string,
  { icon: LucideIcon; label: string; initial: string }
> = {
  task: { icon: Tag, label: "Task", initial: "T" },
  prompt_tokens: { icon: Hash, label: "Tokens", initial: "P" },
};

const PROVIDER_LABEL: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};

function describeCondition(c: RoutingRuleRow["condition"]): string {
  const op = OPERATOR_LABEL[c.operator] ?? c.operator;
  return `${c.field} ${op} ${c.value}`;
}

function ConditionCell({ row }: { row: RoutingRuleRow }) {
  const meta = FIELD_META[row.condition.field] ?? {
    icon: Workflow,
    label: row.condition.field,
    initial: row.condition.field.slice(0, 1).toUpperCase(),
  };

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/40 text-[11px] font-semibold text-muted-foreground">
        {meta.initial}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {describeCondition(row.condition)}
          </span>
          <span className="rounded-full border border-border/60 bg-muted/30 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {meta.label}
          </span>
          <span className="rounded-full border border-border/60 bg-muted/30 px-1.5 py-px font-mono text-[10px] font-semibold tabular-nums text-muted-foreground">
            P{row.priority}
          </span>
        </div>
      </div>
    </div>
  );
}

function DestinationCell({ row }: { row: RoutingRuleRow }) {
  const providerLabel = row.action.provider
    ? PROVIDER_LABEL[row.action.provider]
    : null;

  return (
    <div className="min-w-0">
      <p className="text-sm text-foreground">
        Route to{" "}
        <span className="font-mono font-medium">{row.action.model}</span>
      </p>
      {providerLabel ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{providerLabel}</p>
      ) : null}
    </div>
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

function RuleTimeCell({ row }: { row: RoutingRuleRow }) {
  const iso = row.created_at ?? row.updated_at;
  if (!iso) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }
  return <GovernanceTimeCell iso={iso} />;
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
              No rules configured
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
    <GovernanceDataTable
      isEmpty={false}
      emptyMessage="No rules configured."
      head={
        <>
          <TableHead className={governanceTableHeadClass}>Type</TableHead>
          <TableHead className={governanceTableHeadClass}>Time</TableHead>
          <TableHead className={governanceTableHeadClass}>Condition</TableHead>
          <TableHead className={governanceTableHeadClass}>Action</TableHead>
          <TableHead className={governanceTableHeadClass}>Status</TableHead>
          <TableHead className={cn(governanceTableHeadClass, "text-right")}>
            <span className="sr-only">Actions</span>
          </TableHead>
        </>
      }
    >
      {rows.map((row) => {
        const fieldMeta = FIELD_META[row.condition.field];
        return (
          <GovernanceDataRow
            key={row.id}
            className={cn(!row.enabled && "opacity-70")}
          >
            <TableCell className={governanceTableCellClass}>
              <GovernanceTypeIcon icon={fieldMeta?.icon ?? Workflow} />
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <RuleTimeCell row={row} />
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <ConditionCell row={row} />
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <DestinationCell row={row} />
            </TableCell>
            <TableCell className={governanceTableCellClass}>
              <GovernanceStatusPill
                label={row.enabled ? "Active" : "Disabled"}
                tone={row.enabled ? "success" : "neutral"}
              />
            </TableCell>
            <TableCell
              className={cn(governanceTableCellClass, "text-right")}
            >
              <RuleRowActions row={row} />
            </TableCell>
          </GovernanceDataRow>
        );
      })}
    </GovernanceDataTable>
  );
}
