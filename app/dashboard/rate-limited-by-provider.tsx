"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AnalyticsResponse } from "./analytics-charts";

const numberFormatter = new Intl.NumberFormat();

// Provider identity colors — kept in step with spend-insights.tsx.
const PROVIDER_DOT: Record<string, string> = {
  openai: "bg-emerald-500",
  anthropic: "bg-amber-500",
};

export function RateLimitedByProvider({ data }: { data: AnalyticsResponse }) {
  const { total, by_provider } = data.rate_limited;
  // by_provider arrives sorted by count desc from the backend; the first row is
  // the largest, so it doubles as the bar-scaling denominator.
  const max = by_provider[0]?.count ?? 0;

  return (
    <Card className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-primary/50 to-transparent" />
      <CardHeader>
        <CardTitle className="text-[15px]">Rate limits by provider</CardTitle>
        <CardDescription>
          429 responses in this range, attributed to the provider that throttled
          the request.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            No rate limits (429s) in this range.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="text-foreground">
                <span className="font-semibold tabular-nums">
                  {numberFormatter.format(total)}
                </span>{" "}
                rate limit{total === 1 ? "" : "s"} across{" "}
                {by_provider.length} provider{by_provider.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="flex flex-col gap-3">
              {by_provider.map((row) => {
                const share = max > 0 ? (row.count / max) * 100 : 0;
                return (
                  <div key={row.provider} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs">
                        <span
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            PROVIDER_DOT[row.provider] ?? "bg-zinc-400",
                          )}
                        />
                        <span className="capitalize text-foreground">
                          {row.provider}
                        </span>
                      </span>
                      <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                        {numberFormatter.format(row.count)}
                        <span className="ml-1 font-normal text-muted-foreground/70">
                          {((row.count / total) * 100).toFixed(0)}%
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all"
                        style={{ width: `${Math.max(share, 2)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
