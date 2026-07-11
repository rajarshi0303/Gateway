"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertTriangle,
  MoreHorizontal,
  Pencil,
  Star,
  Trash2,
  Workflow,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  GOAL_LABELS,
  CAPABILITY_LABELS,
  PROVIDER_LABELS,
  OPERATOR_LABELS,
} from "@/lib/validations/routing-policies";
import {
  GovernanceDataRow,
  GovernanceDataTable,
  GovernanceStatusPill,
  GovernanceTypeIcon,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "../cost-governance/governance-table-primitives";
import { deleteRoutingPolicy } from "./actions";
import { PolicyFormDialog } from "./policy-form-dialog";
import type { CatalogModel, RoutingPolicyRow } from "./types";

function FeatureCell({ row }: { row: RoutingPolicyRow }) {
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-2">
        <span className="truncate text-sm font-medium text-foreground">
          {row.is_default ? "Default policy" : row.feature}
        </span>
        {row.is_default ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/70 bg-amber-50 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400">
            <Star className="size-2.5" />
            Default
          </span>
        ) : null}
      </div>
    </div>
  );
}

function SettingsCell({ row }: { row: RoutingPolicyRow }) {
  const hasCaps = row.required_capabilities.length > 0;
  const hasProviders = row.preferred_providers.length > 0;
  const hasModels = row.preferred_models.length > 0;
  const hasTokenRule = !!row.input_token;
  const hasPinnedModel = !!row.pinned_model;

  if (!hasCaps && !hasProviders && !hasModels && !hasTokenRule && !hasPinnedModel) {
    return (
      <span className="text-xs text-muted-foreground">Goal only — no filters</span>
    );
  }

  return (
    <div className="flex min-w-0 flex-wrap gap-1.5">
      {row.pinned_model ? (
        <Badge
          variant="outline"
          className="h-5 max-w-full truncate rounded-md border-amber-300/60 bg-amber-50 px-1.5 font-mono text-[10px] font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-400"
        >
          Pinned → {row.pinned_model}
        </Badge>
      ) : null}
      {row.required_capabilities.map((c) => (
        <Badge
          key={c}
          variant="outline"
          className="h-5 rounded-md border-border/60 bg-muted/20 px-1.5 text-[10px] font-medium"
        >
          {CAPABILITY_LABELS[c]}
        </Badge>
      ))}
      {row.preferred_providers.map((p) => (
        <Badge
          key={p}
          variant="outline"
          className="h-5 rounded-md border-brand-border/40 bg-brand-subtle/30 px-1.5 text-[10px] font-medium text-brand-strong"
        >
          {PROVIDER_LABELS[p]}
        </Badge>
      ))}
      {row.preferred_models.slice(0, 2).map((m) => (
        <Badge
          key={m}
          variant="secondary"
          className="h-5 max-w-36 truncate rounded-md px-1.5 font-mono text-[10px] font-normal"
        >
          {m}
        </Badge>
      ))}
      {row.preferred_models.length > 2 ? (
        <Badge
          variant="secondary"
          className="h-5 rounded-md px-1.5 text-[10px] font-medium"
        >
          +{row.preferred_models.length - 2} models
        </Badge>
      ) : null}
      {row.input_token ? (
        <Badge
          variant="outline"
          className="h-5 max-w-full truncate rounded-md border-violet-200/60 bg-violet-50 px-1.5 font-mono text-[10px] font-normal text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/30 dark:text-violet-400"
        >
          tokens {OPERATOR_LABELS[row.input_token.operator]}{" "}
          {row.input_token.value.toLocaleString()} → {row.input_token.action.model}
        </Badge>
      ) : null}
    </div>
  );
}

function DeletePolicyDialog({
  row,
  open,
  onOpenChange,
}: {
  row: RoutingPolicyRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const result = await deleteRoutingPolicy(row.id);
      if (result.ok) {
        toast.success("Routing policy deleted.");
        onOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  const name = row.is_default ? "the default policy" : `the "${row.feature}" policy`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" />
          </div>
          <DialogTitle>Delete this routing policy?</DialogTitle>
          <DialogDescription className="leading-relaxed">
            Removing {name} means matching{" "}
            <code className="rounded bg-muted px-1 py-px font-mono text-[11px]">
              model: &quot;auto&quot;
            </code>{" "}
            requests fall back to the default policy (or the balanced default).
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
            Keep policy
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Deleting…" : "Delete policy"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PolicyRowActions({
  row,
  catalog,
  hasExistingDefault,
}: {
  row: RoutingPolicyRow;
  catalog: CatalogModel[];
  hasExistingDefault: boolean;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground"
            aria-label="Policy actions"
          >
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            <Pencil className="size-3.5" />
            Edit policy
          </DropdownMenuItem>
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onSelect={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-3.5" />
            Delete policy
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {editOpen ? (
        <PolicyFormDialog
          catalog={catalog}
          policy={row}
          hasExistingDefault={hasExistingDefault}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      ) : null}
      {deleteOpen ? (
        <DeletePolicyDialog row={row} open={deleteOpen} onOpenChange={setDeleteOpen} />
      ) : null}
    </>
  );
}

export function RoutingPoliciesTable({
  rows,
  catalog,
}: {
  rows: RoutingPolicyRow[];
  catalog: CatalogModel[];
}) {
  const hasExistingDefault = rows.some((r) => r.is_default);

  if (rows.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-xl border border-dashed border-border/60 bg-muted/20 px-6 py-16 text-center shadow-sm">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,oklch(0.97_0.04_85/25%),transparent_70%)] dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,oklch(0.28_0.06_55/20%),transparent_70%)]" />
        <div className="relative flex flex-col items-center gap-4">
          <div className="flex size-12 items-center justify-center rounded-2xl border border-border/60 bg-muted/50 text-muted-foreground shadow-sm">
            <Workflow className="size-6" />
          </div>
          <div className="flex max-w-md flex-col gap-1.5">
            <p className="text-sm font-semibold text-foreground">
              No routing policies yet
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Without a policy,{" "}
              <code className="font-mono text-xs">model: &quot;auto&quot;</code>{" "}
              requests use a balanced default. Create a default policy or a
              per-feature policy to take control.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <PolicyFormDialog
              catalog={catalog}
              hasExistingDefault={hasExistingDefault}
              createAs="feature"
            />
            {!hasExistingDefault ? (
              <PolicyFormDialog
                catalog={catalog}
                hasExistingDefault={false}
                createAs="default"
                trigger={
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <Star className="size-4" />
                    Set default policy
                  </Button>
                }
              />
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <GovernanceDataTable
      isEmpty={false}
      emptyMessage="No routing policies configured."
      head={
        <>
          <TableHead className={governanceTableHeadClass}>Type</TableHead>
          <TableHead className={governanceTableHeadClass}>Feature</TableHead>
          <TableHead className={governanceTableHeadClass}>Goal</TableHead>
          <TableHead className={governanceTableHeadClass}>Conditions</TableHead>
          <TableHead className={governanceTableHeadClass}>Status</TableHead>
          <TableHead className={cn(governanceTableHeadClass, "text-right")}>
            <span className="sr-only">Actions</span>
          </TableHead>
        </>
      }
    >
      {rows.map((row) => (
        <GovernanceDataRow key={row.id} className={cn(!row.enabled && "opacity-70")}>
          <TableCell className={governanceTableCellClass}>
            <GovernanceTypeIcon icon={row.is_default ? Star : Workflow} />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <FeatureCell row={row} />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <span className="rounded-full border border-border/60 bg-muted/30 px-2 py-0.5 text-xs font-medium text-foreground">
              {GOAL_LABELS[row.goal]}
            </span>
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <SettingsCell row={row} />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <GovernanceStatusPill
              label={row.enabled ? "Active" : "Disabled"}
              tone={row.enabled ? "success" : "neutral"}
            />
          </TableCell>
          <TableCell className={cn(governanceTableCellClass, "text-right")}>
            <PolicyRowActions
              row={row}
              catalog={catalog}
              hasExistingDefault={hasExistingDefault}
            />
          </TableCell>
        </GovernanceDataRow>
      ))}
    </GovernanceDataTable>
  );
}
