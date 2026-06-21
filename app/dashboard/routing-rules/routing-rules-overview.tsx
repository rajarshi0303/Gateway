import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Layers,
  ListOrdered,
  Sparkles,
  Workflow,
} from "lucide-react";

import { MetricOverviewCard } from "@/components/dashboard/metric-overview-card";
import type { CatalogModel } from "./create-rule-dialog";
import type { RoutingRuleRow } from "./routing-rules-table";

function computeStats(rows: RoutingRuleRow[]) {
  const total = rows.length;
  const enabled = rows.filter((r) => r.enabled).length;
  const uniqueModels = new Set(rows.map((r) => r.action.model)).size;
  const taskRules = rows.filter((r) => r.condition.field === "task").length;
  const tokenRules = rows.filter(
    (r) => r.condition.field === "prompt_tokens",
  ).length;

  return { total, enabled, uniqueModels, taskRules, tokenRules };
}

export function RoutingRulesSetupBanner({
  catalogSize,
}: {
  catalogSize: number;
}) {
  if (catalogSize > 0) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Connect a provider to unlock routing targets
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Intelligent routing needs at least one connected provider key so you can
              pick destination models from your catalog.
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

export function RoutingRulesEmptyBanner() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <Workflow className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Define your first routing override
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Rules apply to{" "}
              <code className="font-mono text-[11px]">model: &quot;auto&quot;</code>{" "}
              requests before any routing goal — the first matching rule wins.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-2">
          <span className="size-1.5 rounded-full bg-amber-500" />
          <span className="text-xs font-medium text-muted-foreground">
            No rules yet
          </span>
        </div>
      </div>
    </div>
  );
}

export function RoutingRulesOverview({
  rows,
  catalog,
}: {
  rows: RoutingRuleRow[];
  catalog: CatalogModel[];
}) {
  const { total, enabled, uniqueModels, taskRules, tokenRules } =
    computeStats(rows);
  const activeRate = total > 0 ? Math.round((enabled / total) * 100) : 0;

  return (
    <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricOverviewCard
        label="Active rules"
        value={String(enabled)}
        icon={CheckCircle2}
        iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        progress={activeRate}
        progressClassName={
          activeRate >= 100 ? "bg-emerald-500" : undefined
        }
        hint="Enabled rules evaluated on every auto-routed request"
      />
      <MetricOverviewCard
        label="Evaluation order"
        value={String(total)}
        icon={ListOrdered}
        iconClassName="bg-violet-500/10 text-violet-600 dark:text-violet-400"
        hint="Lower priority number runs first — first match wins"
      />
      <MetricOverviewCard
        label="Target models"
        value={String(uniqueModels)}
        icon={Layers}
        iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
        hint={
          uniqueModels > 0
            ? `${uniqueModels} distinct model${uniqueModels === 1 ? "" : "s"} across your rules`
            : "Models you route to when a rule matches"
        }
      />
      <MetricOverviewCard
        label="Catalog available"
        value={String(catalog.length)}
        icon={Sparkles}
        iconClassName={
          catalog.length === 0
            ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
            : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
        }
        valueClassName={
          catalog.length === 0
            ? "text-amber-600 dark:text-amber-500"
            : undefined
        }
        hint={
          catalog.length > 0
            ? `${taskRules} task · ${tokenRules} token rules`
            : "Connect provider keys to populate the model picker"
        }
      />
    </div>
  );
}
