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
  anthropic: "bg-[#D4883B]",
};

function StatusPill({ status }: { status: "ok" | "error" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
        status === "ok"
          ? "bg-[#E8F5E9] text-[#1A7A52] dark:bg-emerald-950/50 dark:text-emerald-400"
          : "bg-[#FEF5F7] text-[#DC3545] dark:bg-red-950/50 dark:text-red-400",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "ok" ? "bg-[#1DBF73]" : "bg-[#DC3545]",
        )}
      />
      {status === "ok" ? "OK" : "Error"}
    </span>
  );
}

export function SpendInsights({ data }: { data: AnalyticsResponse }) {
  const { expensive } = data;

  return (
    <div>
      <div className="my-4 flex items-start gap-3.5">
        <div className="flex flex-col gap-0.5">
          <CardTitle className="text-[15px] font-semibold text-[#2C2C2C] dark:text-card-foreground">
            Most expensive requests
          </CardTitle>
          <CardDescription className="text-xs text-[#999999] dark:text-muted-foreground">
            Top 10 single calls by cost — catch runaway prompts before they
            compound.
          </CardDescription>
        </div>
      </div>

      <Card className="relative overflow-hidden transition-all duration-200 hover:shadow-md hover:shadow-black/8 dark:hover:shadow-black/25 bg-[#F9F7F4] border-[#E0D4C4] dark:bg-card dark:border-border">
        <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-[#F4E4D0]/20 via-transparent to-transparent dark:from-primary/4" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-[#D4883B]/45 to-transparent dark:via-primary/60" />

        <CardContent className="p-0">
          {expensive.length === 0 ? (
            <div className="px-6 pb-6 text-sm text-[#999999] dark:text-muted-foreground">
              No requests in this range.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-[#E0D4C4] bg-[#F5F1ED] hover:bg-[#F5F1ED] dark:border-border/60 dark:bg-muted/30 dark:hover:bg-muted/30">
                    <TableHead className="pl-6 text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-muted-foreground">
                      Time
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-muted-foreground">
                      Model
                    </TableHead>
                    <TableHead className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-muted-foreground">
                      Status
                    </TableHead>
                    <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-muted-foreground">
                      Tokens
                    </TableHead>
                    <TableHead className="text-right text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-muted-foreground">
                      Latency
                    </TableHead>
                    <TableHead className="pr-6 text-right text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-muted-foreground">
                      Cost
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {expensive.map((row, i) => (
                    <TableRow
                      key={row.id}
                      className={cn(
                        "border-b border-[#EFEFEF] last:border-0 transition-colors dark:border-border/30",
                        "hover:bg-[#F9F1EB] dark:hover:bg-muted/20",
                        i % 2 === 0
                          ? "bg-white dark:bg-transparent"
                          : "bg-[#FEFDFB] dark:bg-muted/5",
                      )}
                    >
                      <TableCell className="pl-6 font-mono text-xs text-[#888888] dark:text-muted-foreground">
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
                          <span className="max-w-[160px] truncate font-mono text-xs text-[#8B7355] dark:text-amber-400/80">
                            {row.model}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusPill status={row.status} />
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-[#555555] dark:text-foreground/80">
                        {numberFormatter.format(row.total_tokens)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-[#888888] dark:text-muted-foreground">
                        {numberFormatter.format(row.latency_ms)} ms
                      </TableCell>
                      <TableCell className="pr-6 text-right font-mono text-xs font-semibold tabular-nums text-[#D4883B] dark:text-amber-400">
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
    </div>
  );
}
