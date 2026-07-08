"use client";

import { useEffect, useState } from "react";
import { Receipt } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  budgetPeriodsResponseSchema,
  type BudgetPeriod,
} from "@/lib/validations/budget";
import {
  GovernanceDataRow,
  GovernanceDataTable,
  GovernancePeriodCell,
  GovernanceStatusPill,
  GovernanceTimeCell,
  GovernanceTypeIcon,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "./governance-table-primitives";

const BILLING_HISTORY_LIMIT = 10;

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

function BillingSkeleton({ embedded = false }: { embedded?: boolean }) {
  if (embedded) {
    return (
      <div className="space-y-3 py-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="dashboard-surface overflow-hidden rounded-xl border border-border/50">
      <div className="space-y-0 border-b border-border/60 bg-muted/20 px-5 py-3">
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="space-y-3 px-5 py-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}

export function BillingHistory({ embedded = false }: { embedded?: boolean }) {
  const [periods, setPeriods] = useState<BudgetPeriod[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/budgets/periods", { cache: "no-store" });
        if (!res.ok) {
          if (!cancelled) setPeriods([]);
          return;
        }
        const parsed = budgetPeriodsResponseSchema.safeParse(await res.json());
        if (!cancelled && parsed.success) setPeriods(parsed.data.data);
        else if (!cancelled) setPeriods([]);
      } catch {
        if (!cancelled) setPeriods([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (periods === null) return <BillingSkeleton embedded={embedded} />;

  const visible = periods.slice(0, BILLING_HISTORY_LIMIT);

  const table = (
    <GovernanceDataTable
      embedded={embedded}
      isEmpty={visible.length === 0}
      emptyMessage="No billing periods yet — historical spend appears here after your first tracked month."
      head={
        <>
          <TableHead className={governanceTableHeadClass}>Type</TableHead>
          <TableHead className={governanceTableHeadClass}>Time</TableHead>
          <TableHead className={governanceTableHeadClass}>Period</TableHead>
          <TableHead className={governanceTableHeadClass}>Spend</TableHead>
          <TableHead className={governanceTableHeadClass}>Status</TableHead>
        </>
      }
    >
      {visible.map((period) => (
        <GovernanceDataRow key={period.period_start}>
          <TableCell className={governanceTableCellClass}>
            <GovernanceTypeIcon icon={Receipt} />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <GovernanceTimeCell iso={period.period_start} dateOnly />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <GovernancePeriodCell periodStart={period.period_start} />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <span className="text-sm font-medium tabular-nums text-foreground">
              {usd(period.spend_usd)}
            </span>
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <GovernanceStatusPill
              label={period.over_budget ? "Over budget" : "Within budget"}
              tone={period.over_budget ? "danger" : "success"}
            />
          </TableCell>
        </GovernanceDataRow>
      ))}
    </GovernanceDataTable>
  );

  if (embedded) {
    return table;
  }

  return (
    <Card className="rounded-lg gap-0 overflow-hidden py-0 shadow-sm">
      <CardContent className="p-0">
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/60 bg-muted/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <Receipt className="size-4 text-muted-foreground" />
            <CardTitle className="text-sm">Billing history</CardTitle>
          </div>
        </CardHeader>
        <div className="p-4">{table}</div>
      </CardContent>
    </Card>
  );
}
