import "server-only";

import { backend } from "@/lib/backend/client";
import {
  budgetResponseSchema,
  type BudgetResponse,
} from "@/lib/validations/budget";

export const EMPTY_BUDGET_RESPONSE: BudgetResponse = {
  settings: {
    enabled: false,
    monthly_limit_usd: null,
    enforcement_policy: "notify_only",
    alert_thresholds: [80, 90, 100],
    fallback_provider: null,
    fallback_model: null,
    anomaly_enabled: false,
    anomaly_threshold_multiplier: 3,
    anomaly_min_daily_spend_usd: 1,
  },
  status: {
    periodStart: "",
    spendUsd: 0,
    limitUsd: null,
    remainingUsd: null,
    usagePercent: null,
    overBudget: false,
    policy: "notify_only",
  },
  recentActions: [],
  recentAnomalies: [],
};

export async function fetchBudgetResponse(): Promise<{
  data: BudgetResponse;
  error: string | null;
}> {
  try {
    const res = (await backend.get("/budgets")) as { data?: unknown };
    const parsed = budgetResponseSchema.safeParse(res?.data);
    return {
      data: parsed.success ? parsed.data : EMPTY_BUDGET_RESPONSE,
      error: null,
    };
  } catch {
    return {
      data: EMPTY_BUDGET_RESPONSE,
      error: "Failed to load budget settings.",
    };
  }
}
