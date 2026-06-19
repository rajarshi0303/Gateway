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

const PROVIDER_DOT: Record<string, string> = {
  openai: "bg-emerald-500",
  anthropic: "bg-[#D4883B]",
};

export function RateLimitedByProvider({ data }: { data: AnalyticsResponse }) {
  const { total, by_provider } = data.rate_limited;
  const max = by_provider[0]?.count ?? 0;

  return (
    <Card className="relative overflow-hidden transition-all duration-200 hover:shadow-md hover:shadow-black/8 dark:hover:shadow-black/25 bg-[#F9F7F4] border-[#E0D4C4] dark:bg-card dark:border-border">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-[#F4E4D0]/20 via-transparent to-transparent dark:from-primary/4" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-linear-to-r from-transparent via-[#D4883B]/45 to-transparent dark:via-primary/60" />
      <CardHeader>
        <CardTitle className="text-[15px] text-[#2C2C2C] dark:text-card-foreground">
          Rate limits by provider
        </CardTitle>
        <CardDescription className="text-[#999999] dark:text-muted-foreground">
          429 responses in this range, attributed to the provider that throttled
          the request.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <div className="flex items-center gap-2 text-sm text-[#666666] dark:text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 text-[#1DBF73] dark:text-emerald-400" />
            No rate limits (429s) in this range.
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="size-4 shrink-0 text-[#D4883B] dark:text-amber-400" />
              <span className="text-[#555555] dark:text-foreground">
                <span className="font-semibold tabular-nums text-[#2C2C2C] dark:text-foreground">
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
                        <span className="capitalize text-[#2C2C2C] dark:text-foreground">
                          {row.provider}
                        </span>
                      </span>
                      <span className="font-mono text-xs font-medium tabular-nums text-[#2C2C2C] dark:text-foreground">
                        {numberFormatter.format(row.count)}
                        <span className="ml-1 font-normal text-[#999999] dark:text-muted-foreground/70">
                          {((row.count / total) * 100).toFixed(0)}%
                        </span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EDE5DA] dark:bg-muted">
                      <div
                        className="h-full rounded-full bg-[#D4883B] transition-all dark:bg-amber-500"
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
