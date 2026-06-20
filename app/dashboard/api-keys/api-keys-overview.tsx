import { Activity, KeyRound, ShieldOff, Zap } from "lucide-react";

import { StatCard } from "@/components/dashboard/stat-card";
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

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard
        size="compact"
        accent="indigo"
        label="Active keys"
        value={String(activeCount)}
        icon={KeyRound}
        hint="Gateway credentials scoped to your organization"
      />
      <StatCard
        size="compact"
        accent="emerald"
        label="Used this week"
        value={String(usedRecently)}
        icon={Activity}
        hint="Keys with traffic in the last 7 days"
        delta={
          usedRecently > 0
            ? { label: "Live", tone: "good" }
            : activeCount > 0
              ? { label: "Idle", tone: "neutral" }
              : undefined
        }
      />
      <StatCard
        size="compact"
        accent="amber"
        label="Never used"
        value={String(neverUsed)}
        icon={neverUsed > 0 ? ShieldOff : Zap}
        hint={
          neverUsed > 0
            ? "Rotate or revoke keys you no longer need"
            : "All keys have seen at least one request"
        }
        status={neverUsed > 2 ? "warning" : "ok"}
      />
    </div>
  );
}
