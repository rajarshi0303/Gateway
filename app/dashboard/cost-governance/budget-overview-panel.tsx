"use client";

import type { BudgetStatus } from "@/lib/validations/budget";
import { BudgetStatusPanel } from "./budget-status";

export function BudgetOverviewPanel({
  status,
}: {
  status: BudgetStatus;
  enabled?: boolean;
}) {
  return <BudgetStatusPanel status={status} embedded />;
}
