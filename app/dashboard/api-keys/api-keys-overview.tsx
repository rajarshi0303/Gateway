import { Activity, KeyRound, ShieldOff, Zap } from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import type { ApiKeyRow } from "./api-keys-table";

const SEVEN_DAYS_MS = 7 * 86_400_000;

function computeStats(rows: ApiKeyRow[]) {
  const now = Date.now();
  const activeCount = rows.length;
  const usedRecently = rows.filter((r) => {
    if (!r.lastUsedAt) return false;
    const t = new Date(r.lastUsedAt).getTime();
    return !Number.isNaN(t) && now - t <= SEVEN_DAYS_MS;
  }).length;
  const neverUsed = rows.filter((r) => !r.lastUsedAt).length;

  return { activeCount, usedRecently, neverUsed };
}

export function ApiKeysSetupBanner() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <KeyRound className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Issue your first gateway credential
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Create an <code className="font-mono text-[11px]">ag_live_</code>{" "}
              key to authenticate apps, scripts, and CI pipelines against the
              gateway.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-2">
          <span className="size-1.5 rounded-full bg-amber-500" />
          <span className="text-xs font-medium text-muted-foreground">
            No keys yet
          </span>
        </div>
      </div>
    </div>
  );
}

export function ApiKeysOverview({ rows }: { rows: ApiKeyRow[] }) {
  const { activeCount, usedRecently, neverUsed } = computeStats(rows);
  const usageRate =
    activeCount > 0 ? Math.round((usedRecently / activeCount) * 100) : 0;

  return (
    <div className="grid items-start gap-4 sm:grid-cols-3">
      <MetricOverviewCard
        label="Active keys"
        value={String(activeCount)}
        icon={KeyRound}
        iconClassName="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
        hint="Gateway credentials scoped to your organization"
      />
      <MetricOverviewCard
        label="Used this week"
        value={String(usedRecently)}
        icon={Activity}
        iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        valueClassName={
          usedRecently > 0
            ? undefined
            : activeCount > 0
              ? "text-muted-foreground"
              : undefined
        }
        progress={activeCount > 0 ? usageRate : undefined}
        progressClassName={
          usageRate >= 100 ? "bg-emerald-500" : undefined
        }
        hint="Keys with traffic in the last 7 days"
      />
      <MetricOverviewCard
        label="Never used"
        value={String(neverUsed)}
        icon={neverUsed > 0 ? ShieldOff : Zap}
        iconClassName={
          neverUsed > 2
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : "bg-sky-500/10 text-sky-600 dark:text-sky-400"
        }
        valueClassName={
          neverUsed > 2 ? "text-amber-600 dark:text-amber-500" : undefined
        }
        hint={
          neverUsed > 0
            ? "Rotate or revoke keys you no longer need"
            : "All keys have seen at least one request"
        }
      />
    </div>
  );
}
