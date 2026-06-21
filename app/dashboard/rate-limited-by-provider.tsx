"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AnalyticsResponse } from "./analytics-charts";

const numberFormatter = new Intl.NumberFormat();

const PROVIDER_BAR: Record<string, string> = {
  openai: "bg-emerald-500",
  anthropic: "bg-violet-500",
};

const PROVIDER_DOT: Record<string, string> = {
  openai: "bg-emerald-500",
  anthropic: "bg-violet-500",
};

export function RateLimitedByProvider({ data }: { data: AnalyticsResponse }) {
  const { total, by_provider } = data.rate_limited;
  const max = by_provider[0]?.count ?? 0;

  return (
    <Card className="gap-0 border-border/60 bg-card py-0 shadow-sm">
      <CardContent className="px-4 py-3.5">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-2">
              <div
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                  total > 0
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
                )}
              >
                {total > 0 ? (
                  <AlertTriangle className="size-3.5" />
                ) : (
                  <ShieldCheck className="size-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Rate limits by provider
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                  429 responses in this range, attributed to the throttling
                  provider
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-0.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Period total
              </span>
              <span
                className={cn(
                  "text-lg font-bold tabular-nums leading-none tracking-tight",
                  total > 0
                    ? "text-amber-600 dark:text-amber-500"
                    : "text-emerald-600 dark:text-emerald-500",
                )}
              >
                {numberFormatter.format(total)}
              </span>
            </div>
          </div>

          {total === 0 ? (
            <p className="text-[11px] leading-snug text-muted-foreground">
              No rate limits (429s) in this range.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-[11px] text-muted-foreground">
                {numberFormatter.format(total)} rate limit
                {total === 1 ? "" : "s"} across {by_provider.length} provider
                {by_provider.length === 1 ? "" : "s"}
              </p>
              <div className="flex flex-col gap-2.5">
                {by_provider.map((row) => {
                  const share = max > 0 ? (row.count / max) * 100 : 0;
                  const barColor =
                    PROVIDER_BAR[row.provider] ?? "bg-amber-500";

                  return (
                    <div key={row.provider} className="flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs text-foreground">
                          <span
                            className={cn(
                              "size-1.5 shrink-0 rounded-full",
                              PROVIDER_DOT[row.provider] ?? "bg-muted-foreground",
                            )}
                          />
                          <span className="capitalize">{row.provider}</span>
                        </span>
                        <span className="text-xs font-medium tabular-nums text-foreground">
                          {numberFormatter.format(row.count)}
                          <span className="ml-1 font-normal text-muted-foreground">
                            {((row.count / total) * 100).toFixed(0)}%
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C2340]/90 dark:bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            barColor,
                          )}
                          style={{ width: `${Math.max(share, 2)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
