"use client";

import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { BudgetStatus } from "@/lib/validations/budget";
import { BudgetStatusPanel } from "./budget-status";
import { ForecastPanel } from "./forecast-panel";

function SubsectionHeader({
  title,
  badge,
  badgeClassName,
}: {
  title: string;
  badge: string;
  badgeClassName?: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <Badge variant="outline" className={badgeClassName}>
        {badge}
      </Badge>
    </div>
  );
}

export function BudgetOverviewPanel({
  status,
  enabled,
}: {
  status: BudgetStatus;
  enabled: boolean;
}) {
  return (
    <div className="flex flex-col">
      <section>
        <SubsectionHeader
          title="Budget status"
          badge="Live"
          badgeClassName="border-emerald-200/60 bg-emerald-50 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
        />
        <BudgetStatusPanel status={status} embedded />
      </section>

      <Separator className="my-6" />

      <section>
        <SubsectionHeader
          title="Spend forecast"
          badge="Daily"
          badgeClassName="border-brand-border/50 bg-brand-subtle/60 text-[10px] font-semibold text-brand-strong"
        />
        <ForecastPanel enabled={enabled} embedded />
      </section>
    </div>
  );
}
