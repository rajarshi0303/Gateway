"use client";

import Link from "next/link";
import { Settings2, TrendingUp } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AnalyticsSection } from "./analytics-section";
import { ForecastPanel } from "./cost-governance/forecast-panel";

export function CostSpendForecastSection({ enabled }: { enabled: boolean }) {
  return (
    <AnalyticsSection
      id="spend-forecast"
      title="Spend forecast"
      description="Projected month-end spend from usage so far — updated daily from current trends."
    >
      {enabled ? (
        <ForecastPanel enabled={enabled} embedded />
      ) : (
        <Card className="axion-card dashboard-surface gap-0 overflow-hidden border-border/50 py-0">
          <CardContent className="flex flex-col items-center gap-4 px-4 py-10 text-center sm:flex-row sm:justify-between sm:px-5 sm:text-left">
            <div className="flex min-w-0 flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-3">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-brand-subtle/70 text-brand-strong ring-1 ring-brand-border/40">
                <TrendingUp className="size-3.5" />
              </div>
              <div className="max-w-md">
                <p className="text-sm font-medium text-foreground">
                  Budget tracking is off
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Enable budget enforcement in Cost Governance to see daily
                  spend projections and projected month-end cost.
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 shrink-0 gap-1.5 text-xs"
              asChild
            >
              <Link href="/dashboard/cost-governance">
                <Settings2 className="size-3.5" />
                Configure budgets
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </AnalyticsSection>
  );
}
