import { ExternalLink, ShieldCheck } from "lucide-react";
import Link from "next/link";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  GUARDRAIL_TYPE_LABELS,
  type GuardrailViolation,
} from "@/lib/validations/guardrails";

// ─── helpers ──────────────────────────────────────────────────────────────

function relativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const s = Math.floor(diffMs / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(isoString).toLocaleDateString();
}

function TypeBadge({ type }: { type: string }) {
  const label = GUARDRAIL_TYPE_LABELS[type] ?? type;
  const styles: Record<string, string> = {
    pii: "border-blue-200/60 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/20 dark:text-blue-400",
    prompt_injection:
      "border-purple-200/60 bg-purple-50 text-purple-700 dark:border-purple-800/40 dark:bg-purple-950/20 dark:text-purple-400",
    keyword_blocking:
      "border-amber-200/60 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-400",
    max_input_tokens:
      "border-border/60 bg-muted/60 text-muted-foreground",
    max_cost_per_request:
      "border-emerald-200/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/20 dark:text-emerald-400",
  };
  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold",
        styles[type] ?? "border-border/60 bg-muted/60 text-muted-foreground",
      )}
    >
      {label}
    </span>
  );
}

function PhasePill({ phase }: { phase: string }) {
  const isAfter = phase.toLowerCase().includes("after");
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium",
        isAfter
          ? "border-brand-border/50 bg-brand-subtle/50 text-brand-strong"
          : "border-blue-200/60 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/20 dark:text-blue-400",
      )}
    >
      {phase}
    </span>
  );
}

function ActionBadge({ action }: { action: string }) {
  const styles: Record<string, string> = {
    block:
      "border-red-200/60 bg-red-50 text-red-700 dark:border-red-800/40 dark:bg-red-950/20 dark:text-red-400",
    mask: "border-amber-200/60 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-400",
    warn: "border-orange-200/60 bg-orange-50 text-orange-700 dark:border-orange-800/40 dark:bg-orange-950/20 dark:text-orange-400",
    detect:
      "border-border/60 bg-muted/60 text-muted-foreground",
  };
  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold",
        styles[action] ?? "border-border/60 bg-muted/60 text-muted-foreground",
      )}
    >
      {action}
    </span>
  );
}

// ─── component ────────────────────────────────────────────────────────────

export function GuardrailViolationsTable({
  rows,
}: {
  rows: GuardrailViolation[];
}) {
  if (rows.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 dark:border-emerald-800/40 dark:bg-emerald-950/20">
            <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">
              No violations detected
            </p>
            <p className="mt-0.5 max-w-sm text-xs leading-relaxed text-muted-foreground">
              All recent requests passed your guardrail checks. Enable
              detection rules above to start monitoring traffic.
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
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border/60 bg-muted/20 hover:bg-muted/20">
              <HeadCell>When</HeadCell>
              <HeadCell>Guardrail</HeadCell>
              <HeadCell className="hidden sm:table-cell">Phase</HeadCell>
              <HeadCell>Action</HeadCell>
              <HeadCell className="hidden md:table-cell">Reason</HeadCell>
              <HeadCell className="hidden lg:table-cell">Model</HeadCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                className="group border-border/60 transition-colors hover:bg-brand-subtle/10"
              >
                <TableCell className="py-3 whitespace-nowrap">
                  <span
                    className="cursor-default text-xs font-medium text-foreground sm:text-sm"
                    title={new Date(row.created_at).toLocaleString()}
                  >
                    {relativeTime(row.created_at)}
                  </span>
                </TableCell>
                <TableCell className="py-3">
                  <TypeBadge type={row.guardrail_type} />
                </TableCell>
                <TableCell className="hidden py-3 sm:table-cell">
                  <PhasePill phase={row.phase} />
                </TableCell>
                <TableCell className="py-3">
                  <ActionBadge action={row.action} />
                </TableCell>
                <TableCell className="hidden max-w-xs py-3 md:table-cell">
                  <span
                    className="block truncate text-xs text-muted-foreground"
                    title={row.reason}
                  >
                    {row.reason}
                  </span>
                </TableCell>
                <TableCell className="hidden py-3 lg:table-cell">
                  <span className="font-mono text-xs text-muted-foreground">
                    {row.model ?? "—"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-muted/10 px-4 py-2.5">
        <span className="text-[11px] text-muted-foreground">
          Showing last {rows.length} violations
        </span>
        <Link
          href="/dashboard/request-logs"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground transition-colors hover:text-brand-strong"
        >
          Request logs
          <ExternalLink className="size-3" />
        </Link>
      </div>
    </div>
  );
}

function HeadCell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <TableHead
      className={cn(
        "h-10 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground",
        className,
      )}
    >
      {children}
    </TableHead>
  );
}

