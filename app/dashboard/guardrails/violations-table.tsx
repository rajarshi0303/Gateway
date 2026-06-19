import { ShieldCheck, AlertTriangle } from "lucide-react";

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
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 dark:border-emerald-800/40 dark:bg-emerald-950/20">
          <ShieldCheck className="size-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-foreground">
            No violations detected
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            All requests are passing your guardrail checks.
          </p>
        </div>
      </div>
    );
  }

  const now = Date.now();
  const todayCount = rows.filter(
    (r) => now - new Date(r.created_at).getTime() < 86_400_000,
  ).length;
  const weekCount = rows.filter(
    (r) => now - new Date(r.created_at).getTime() < 7 * 86_400_000,
  ).length;

  return (
    <div className="flex flex-col gap-4">
      {/* Stats bar */}
      <div className="flex items-center gap-0 overflow-hidden rounded-xl border border-border/60 bg-card divide-x divide-border/60">
        <StatCell label="Total (last 50)" value={rows.length} />
        <StatCell label="Today" value={todayCount} />
        <StatCell label="This week" value={weekCount} />
        <div className="flex flex-1 items-center justify-end gap-2 px-4 py-3">
          <AlertTriangle className="size-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            Reasons never contain matched content
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="border-border/60 hover:bg-transparent">
              <HeadCell>When</HeadCell>
              <HeadCell>Guardrail</HeadCell>
              <HeadCell>Phase</HeadCell>
              <HeadCell>Action</HeadCell>
              <HeadCell>Reason</HeadCell>
              <HeadCell>Model</HeadCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                className="border-border/60 transition-colors hover:bg-brand-subtle/10"
              >
                <TableCell className="py-3 whitespace-nowrap">
                  <span
                    className="cursor-default text-sm text-foreground"
                    title={new Date(row.created_at).toLocaleString()}
                  >
                    {relativeTime(row.created_at)}
                  </span>
                </TableCell>
                <TableCell className="py-3">
                  <TypeBadge type={row.guardrail_type} />
                </TableCell>
                <TableCell className="py-3">
                  <PhasePill phase={row.phase} />
                </TableCell>
                <TableCell className="py-3">
                  <ActionBadge action={row.action} />
                </TableCell>
                <TableCell className="max-w-xs py-3">
                  <span
                    className="block truncate text-xs text-muted-foreground"
                    title={row.reason}
                  >
                    {row.reason}
                  </span>
                </TableCell>
                <TableCell className="py-3">
                  <span className="font-mono text-xs text-muted-foreground">
                    {row.model ?? "—"}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function HeadCell({ children }: { children: React.ReactNode }) {
  return (
    <TableHead className="h-10 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </TableHead>
  );
}

function StatCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col px-5 py-3">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <span className="text-lg font-semibold tabular-nums text-foreground">
        {value}
      </span>
    </div>
  );
}
