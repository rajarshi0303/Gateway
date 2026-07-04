"use client";

import Link from "next/link";
import { Settings2 } from "lucide-react";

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
        <Card className="gap-0 rounded-lg border-dashed border-border/60 bg-muted/20 py-0 shadow-none">
          <CardContent className="flex flex-col items-center gap-4 px-5 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
            <div className="max-w-md">
              <p className="text-sm font-medium text-foreground">
                Budget tracking is off
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Enable budget enforcement in Cost Governance to see daily spend
                projections and projected month-end cost.
              </p>
            </div>
            <Button variant="outline" size="sm" className="shrink-0 gap-1.5" asChild>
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
