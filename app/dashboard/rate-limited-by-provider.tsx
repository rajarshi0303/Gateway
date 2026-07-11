"use client";

import { AlertTriangle, ShieldCheck } from "lucide-react";

import { ProviderLogo } from "@/components/provider-logo";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { AnalyticsResponse } from "./analytics-charts";

const numberFormatter = new Intl.NumberFormat();

const PROVIDER_BAR: Record<string, string> = {
  openai: "bg-[var(--chart-success)]",
  anthropic: "bg-[var(--chart-bar)]",
};

export function RateLimitedByProvider({ data }: { data: AnalyticsResponse }) {
  const { total, by_provider } = data.rate_limited;
  const max = by_provider[0]?.count ?? 0;

  return (
    <Card className="dashboard-surface gap-0 border-border/50 py-0">
      <CardContent className="px-4 py-3.5">
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-2">
              <div
                className={cn(
                  "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md ring-1",
                  total > 0
                    ? "bg-amber-500/8 text-amber-700 ring-amber-500/15 dark:text-amber-400"
                    : "bg-muted/60 text-muted-foreground ring-border/50",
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
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-foreground",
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
                    PROVIDER_BAR[row.provider] ?? "bg-[var(--chart-warning)]";

                  return (
                    <div key={row.provider} className="flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs text-foreground">
                          <ProviderLogo provider={row.provider} size={18} />
                          <span className="capitalize">{row.provider}</span>
                        </span>
                        <span className="text-xs font-medium tabular-nums text-foreground">
                          {numberFormatter.format(row.count)}
                          <span className="ml-1 font-normal text-muted-foreground">
                            {((row.count / total) * 100).toFixed(0)}%
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted/80">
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
