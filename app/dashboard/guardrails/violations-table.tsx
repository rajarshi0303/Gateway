import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  GUARDRAIL_TYPE_LABELS,
  type GuardrailViolation,
} from "@/lib/validations/guardrails";

function actionVariant(
  action: string,
): "default" | "secondary" | "destructive" | "outline" {
  if (action === "block") return "destructive";
  if (action === "mask" || action === "warn") return "secondary";
  return "outline"; // detect
}

export function GuardrailViolationsTable({
  rows,
}: {
  rows: GuardrailViolation[];
}) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card/50 px-6 py-12 text-center">
        <ShieldCheck className="size-6 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          No guardrail violations recorded yet.
        </p>
      </div>
    );
  }

  return (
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
              className="border-border/60 transition-colors hover:bg-muted/30"
            >
              <TableCell className="py-3 whitespace-nowrap text-muted-foreground">
                {new Date(row.created_at).toLocaleString()}
              </TableCell>
              <TableCell className="py-3 font-medium text-foreground">
                {GUARDRAIL_TYPE_LABELS[row.guardrail_type] ?? row.guardrail_type}
              </TableCell>
              <TableCell className="py-3 text-muted-foreground">{row.phase}</TableCell>
              <TableCell className="py-3">
                <Badge variant={actionVariant(row.action)}>{row.action}</Badge>
              </TableCell>
              <TableCell className="py-3 text-muted-foreground">{row.reason}</TableCell>
              <TableCell className="py-3 text-muted-foreground">
                {row.model ?? "—"}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function HeadCell({ children }: { children: React.ReactNode }) {
  return (
    <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
      {children}
    </TableHead>
  );
}
