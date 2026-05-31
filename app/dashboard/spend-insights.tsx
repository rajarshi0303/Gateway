"use client";

import { Badge } from "@/components/ui/badge";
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
import type { AnalyticsResponse } from "./analytics-charts";

const numberFormatter = new Intl.NumberFormat();
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatCost(value: number | null): string {
  if (value == null) return "—";
  if (value === 0) return "$0";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

export function SpendInsights({ data }: { data: AnalyticsResponse }) {
  const { expensive } = data;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Most expensive requests</CardTitle>
          <CardDescription>
            Top 10 single calls by cost — catch runaway prompts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {expensive.length === 0 ? (
            <p className="text-sm text-muted-foreground">No requests in this range.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Started</TableHead>
                  <TableHead>Model</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Tokens</TableHead>
                  <TableHead className="text-right">Latency</TableHead>
                  <TableHead className="text-right">Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expensive.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {dateFormatter.format(new Date(row.started_at))}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{row.model}</TableCell>
                    <TableCell>
                      <Badge variant={row.status === "ok" ? "secondary" : "destructive"}>
                        {row.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {numberFormatter.format(row.total_tokens)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {numberFormatter.format(row.latency_ms)} ms
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatCost(row.cost_usd)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
    </Card>
  );
}
