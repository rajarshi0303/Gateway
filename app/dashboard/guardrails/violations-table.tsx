"use client";

import {
  DollarSign,
  ExternalLink,
  Fingerprint,
  Hash,
  ShieldAlert,
  ShieldCheck,
  TextSearch,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import {
  GUARDRAIL_TYPE_LABELS,
  type GuardrailViolation,
} from "@/lib/validations/guardrails";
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

const GUARDRAIL_META: Record<
  string,
  { icon: LucideIcon; initial: string }
> = {
  pii: { icon: Fingerprint, initial: "P" },
  prompt_injection: { icon: ShieldAlert, initial: "I" },
  keyword_blocking: { icon: TextSearch, initial: "K" },
  max_input_tokens: { icon: Hash, initial: "T" },
  max_cost_per_request: { icon: DollarSign, initial: "C" },
};

const PROVIDER_LABEL: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
};

function guardrailLabel(type: string): string {
  return GUARDRAIL_TYPE_LABELS[type] ?? type.replace(/_/g, " ");
}

function actionStatus(action: string): {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral" | "info";
} {
  switch (action) {
    case "block":
      return { label: "Blocked", tone: "danger" };
    case "mask":
      return { label: "Masked", tone: "warning" };
    case "warn":
      return { label: "Warning", tone: "warning" };
    case "detect":
      return { label: "Detected", tone: "info" };
    default:
      return {
        label: action.charAt(0).toUpperCase() + action.slice(1),
        tone: "neutral",
      };
  }
}

function GuardrailCell({ row }: { row: GuardrailViolation }) {
  const meta = GUARDRAIL_META[row.guardrail_type] ?? {
    icon: ShieldAlert,
    initial: guardrailLabel(row.guardrail_type).slice(0, 1).toUpperCase(),
  };

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="flex size-7 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/40 text-[11px] font-semibold text-muted-foreground">
        {meta.initial}
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-medium text-foreground">
            {guardrailLabel(row.guardrail_type)}
          </span>
          <span className="rounded-full border border-border/60 bg-muted/30 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {row.phase}
          </span>
        </div>
      </div>
    </div>
  );
}

function ModelCell({ row }: { row: GuardrailViolation }) {
  if (!row.model) {
    return <span className="text-sm text-muted-foreground">—</span>;
  }

  const providerLabel = row.provider ? PROVIDER_LABEL[row.provider] : null;

  return (
    <div className="min-w-0">
      <p className="truncate font-mono text-sm font-medium text-foreground">
        {row.model}
      </p>
      {providerLabel ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{providerLabel}</p>
      ) : null}
    </div>
  );
}

export function GuardrailViolationsTable({
  rows,
}: {
  rows: GuardrailViolation[];
}) {
  if (rows.length === 0) {
    return (
      <div className="overflow-hidden rounded-lg border border-border/60 bg-card">
        <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 dark:border-emerald-800/40 dark:bg-emerald-950/20">
            <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              No violations detected
            </p>
            <p className="mt-0.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
              All recent requests passed your guardrail checks. Enable detection
              rules above to start monitoring traffic.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center border-t border-border/50 bg-muted/10 px-5 py-3">
          <Link
            href="/dashboard/request-logs"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Inspect full request history
            <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <GovernanceDataTable
        isEmpty={false}
        emptyMessage="No violations detected."
        head={
          <>
            <TableHead className={governanceTableHeadClass}>Type</TableHead>
            <TableHead className={governanceTableHeadClass}>Time</TableHead>
            <TableHead className={governanceTableHeadClass}>Guardrail</TableHead>
            <TableHead className={governanceTableHeadClass}>Model</TableHead>
            <TableHead className={governanceTableHeadClass}>Reason</TableHead>
            <TableHead className={governanceTableHeadClass}>Status</TableHead>
          </>
        }
      >
        {rows.map((row) => {
          const meta = GUARDRAIL_META[row.guardrail_type] ?? {
            icon: ShieldAlert,
          };
          const action = actionStatus(row.action);

          return (
            <GovernanceDataRow key={row.id}>
              <TableCell className={governanceTableCellClass}>
                <GovernanceTypeIcon icon={meta.icon} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <GovernanceTimeCell iso={row.created_at} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <GuardrailCell row={row} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <ModelCell row={row} />
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <span
                  className="block max-w-xs truncate text-sm text-foreground"
                  title={row.reason}
                >
                  {row.reason}
                </span>
              </TableCell>
              <TableCell className={governanceTableCellClass}>
                <GovernanceStatusPill
                  label={action.label}
                  tone={action.tone}
                />
              </TableCell>
            </GovernanceDataRow>
          );
        })}
      </GovernanceDataTable>

      <div className="flex items-center justify-between gap-3 px-1">
        <span className="text-[11px] text-muted-foreground">
          Showing last {rows.length} violations
        </span>
        <Link
          href="/dashboard/request-logs"
          className={cn(
            "inline-flex items-center gap-1 text-[11px] font-medium text-foreground transition-colors hover:text-brand-strong",
          )}
        >
          Request logs
          <ExternalLink className="size-3" />
        </Link>
      </div>
    </div>
  );
}
