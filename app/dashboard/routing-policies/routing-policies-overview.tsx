import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  Sparkles,
  Star,
  Workflow,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import type { CatalogModel, RoutingPolicyRow } from "./types";

function computeStats(rows: RoutingPolicyRow[]) {
  const total = rows.length;
  const enabled = rows.filter((r) => r.enabled).length;
  const hasDefault = rows.some((r) => r.is_default);
  const features = rows.filter((r) => !r.is_default).length;
  const tokenRules = rows.filter((r) => r.input_token).length;
  return { total, enabled, hasDefault, features, tokenRules };
}

export function RoutingPoliciesSetupBanner({
  catalogSize,
}: {
  catalogSize: number;
}) {
  if (catalogSize > 0) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Connect a provider to unlock routing targets
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Intelligent routing needs at least one connected provider key so you can
              pick preferred and pinned models from your catalog.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/provider-keys"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/50"
        >
          Provider keys
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

export function RoutingPoliciesEmptyBanner() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <Workflow className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Create your first routing policy
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Until then,{" "}
              <code className="font-mono text-[11px]">model: &quot;auto&quot;</code>{" "}
              requests use a balanced default across your connected providers.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-2">
          <span className="size-1.5 rounded-full bg-brand" />
          <span className="text-xs font-medium text-muted-foreground">
            No policies yet
          </span>
        </div>
      </div>
    </div>
  );
}

export function RoutingPoliciesOverview({
  rows,
  catalog,
}: {
  rows: RoutingPolicyRow[];
  catalog: CatalogModel[];
}) {
  const { total, enabled, hasDefault, features, tokenRules } = computeStats(rows);
  const activeRate = total > 0 ? Math.round((enabled / total) * 100) : 0;

  return (
    <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricOverviewCard
        label="Active policies"
        value={String(enabled)}
        icon={CheckCircle2}
        iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        progress={activeRate}
        progressClassName={activeRate >= 100 ? "bg-emerald-500" : undefined}
        hint="Enabled policies the router can resolve"
      />
      <MetricOverviewCard
        label="Default policy"
        value={hasDefault ? "Set" : "Not set"}
        icon={Star}
        iconClassName={
          hasDefault
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : "bg-muted text-muted-foreground"
        }
        valueClassName={hasDefault ? undefined : "text-muted-foreground"}
        hint={
          hasDefault
            ? "Used when no feature matches"
            : "Falls back to a balanced default"
        }
      />
      <MetricOverviewCard
        label="Feature policies"
        value={String(features)}
        icon={Workflow}
        iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
        hint={
          tokenRules > 0
            ? `${tokenRules} with an input-token rule`
            : "One policy per feature"
        }
      />
      <MetricOverviewCard
        label="Catalog available"
        value={String(catalog.length)}
        icon={Layers}
        iconClassName={
          catalog.length === 0
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
        }
        valueClassName={
          catalog.length === 0 ? "text-amber-600 dark:text-amber-500" : undefined
        }
        hint={
          catalog.length > 0
            ? "Models you can prefer or pin"
            : "Connect provider keys to populate the picker"
        }
      />
    </div>
  );
}
