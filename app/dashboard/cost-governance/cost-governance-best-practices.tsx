import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  CircleDollarSign,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const PRACTICES = [
  {
    icon: Bell,
    title: "Layer alerts before hard stops",
    description:
      "Start with notify-only and 80/90/100% thresholds. You'll catch runaway spend early without blocking production traffic.",
  },
  {
    icon: ShieldAlert,
    title: "Use fallback for graceful degradation",
    description:
      "Fallback model policy keeps requests flowing while reducing cost — ideal when uptime matters more than model tier.",
  },
  {
    icon: TrendingUp,
    title: "Review forecasts weekly",
    description:
      "Daily projections show where you'll land by month-end. Adjust limits or routing before you hit the cap, not after.",
  },
] as const;

export function CostGovernanceBestPractices() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">Best practices</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Roll out cost controls safely as your API traffic scales
        </p>
      </div>

      <Card className="rounded-lg gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-border/50 bg-brand-subtle/30 dark:bg-brand-subtle/10">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
              <CircleDollarSign className="size-4" />
            </div>
            <div className="min-w-0 space-y-1">
              <CardTitle className="text-sm">
                Enable enforcement before tuning policies
              </CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                The master toggle must be on for spend tracking, alerts, and
                over-budget behavior to take effect. Save after each change —
                settings apply to the next request immediately.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="grid divide-y divide-border/50 p-0 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {PRACTICES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex flex-col gap-2 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                  <p className="text-xs font-semibold text-foreground">
                    {item.title}
                  </p>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </CardContent>

        <CardFooter className="justify-between gap-3 border-t border-border/50 bg-muted/20 py-3">
          <p className="text-[11px] text-muted-foreground">
            Pair monthly budgets with Guardrails for request safety, PII
            screening, and token limits.
          </p>
          <Button variant="ghost" size="xs" asChild className="shrink-0 text-[11px]">
            <Link href="/dashboard/guardrails">
              Open guardrails
              <ArrowUpRight className="size-3" />
            </Link>
          </Button>
        </CardFooter>
      </Card>
    </section>
  );
}
