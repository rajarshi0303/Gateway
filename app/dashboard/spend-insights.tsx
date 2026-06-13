"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn, formatCostUsd } from "@/lib/utils";
import type { AnalyticsResponse } from "./analytics-charts";

const numberFormatter = new Intl.NumberFormat();
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const PROVIDER_DOT: Record<string, string> = {
  openai: "bg-emerald-500",
  anthropic: "bg-amber-500",
};

function StatusPill({ status }: { status: "ok" | "error" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        status === "ok"
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-red-500/10 text-red-700 dark:text-red-400",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "ok" ? "bg-emerald-500" : "bg-red-500",
        )}
      />
      {status === "ok" ? "OK" : "Error"}
    </span>
  );
}

export function SpendInsights({ data }: { data: AnalyticsResponse }) {
  const { expensive } = data;

  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-primary/50 to-transparent" />
      <CardHeader>
        <CardTitle className="text-[15px]">Most expensive requests</CardTitle>
        <CardDescription>
          Top 10 single calls by cost — catch runaway prompts before they compound.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        {expensive.length === 0 ? (
          <div className="px-6 pb-6 text-sm text-muted-foreground">
            No requests in this range.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-border/60 hover:bg-transparent">
                  <TableHead className="pl-6 text-xs">Time</TableHead>
                  <TableHead className="text-xs">Model</TableHead>
                  <TableHead className="text-xs">Status</TableHead>
                  <TableHead className="text-right text-xs">Tokens</TableHead>
                  <TableHead className="text-right text-xs">Latency</TableHead>
                  <TableHead className="pr-6 text-right text-xs">
                    Cost
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expensive.map((row) => (
                  <TableRow
                    key={row.id}
                    className="border-b border-border/40 last:border-0"
                  >
                    <TableCell className="pl-6 font-mono text-xs text-muted-foreground">
                      {dateFormatter.format(new Date(row.started_at))}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            PROVIDER_DOT[row.provider] ?? "bg-zinc-400",
                          )}
                        />
                        <span className="max-w-[160px] truncate font-mono text-xs text-foreground/90">
                          {row.model}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusPill status={row.status} />
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {numberFormatter.format(row.total_tokens)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {numberFormatter.format(row.latency_ms)} ms
                    </TableCell>
                    <TableCell className="pr-6 text-right font-mono text-xs font-medium tabular-nums">
                      {formatCostUsd(row.cost_usd)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
