"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Activity,
  Calculator,
  CheckCircle2,
  Save,
  Settings2,
  TriangleAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FeatureSectionShell,
  type FeatureSectionItem,
} from "@/components/dashboard/feature-section-shell";
import { cn } from "@/lib/utils";
import type {
  BudgetAction,
  BudgetSettings,
  BudgetStatus,
  CostAnomaly,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-policies/types";
import { AlertsBillingPanel } from "./alerts-billing-panel";
import {
  CostGovernanceAnalyticsNote,
  CostGovernanceOverview,
} from "./cost-governance-overview";
import {
  CostGovernanceForm,
  type CostGovernanceSaveActions,
} from "./cost-governance-form";
import { RecentAnomalies } from "./recent-anomalies";
import { WhatIfPanel } from "./what-if-panel";

function ConfigurationActions({
  saveActions,
}: {
  saveActions: CostGovernanceSaveActions | null;
}) {
  if (!saveActions) return null;

  return (
    <div className="flex items-center gap-2">
      {saveActions.hasChanges ? (
        <Badge
          variant="outline"
          className="hidden border-amber-200/60 bg-amber-50 text-[10px] font-semibold text-amber-700 sm:inline-flex dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400"
        >
          <span className="mr-1.5 size-1.5 animate-pulse rounded-full bg-amber-500" />
          Unsaved changes
        </Badge>
      ) : (
        <Badge
          variant="outline"
          className="hidden border-emerald-200/60 bg-emerald-50 text-[10px] font-semibold text-emerald-700 sm:inline-flex dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
        >
          <CheckCircle2 className="mr-1 size-3" />
          Up to date
        </Badge>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={saveActions.isPending || !saveActions.hasChanges}
        className="h-8 text-xs transition-all duration-200 hover:bg-muted/50"
        onClick={saveActions.onReset}
      >
        Reset
      </Button>
      <Button
        type="button"
        size="sm"
        disabled={saveActions.isPending || !saveActions.hasChanges}
        className={cn(
          "h-8 gap-1.5 text-xs transition-all duration-200",
          saveActions.hasChanges && "shadow-sm shadow-brand-border/20",
        )}
        onClick={saveActions.onSave}
      >
        {saveActions.isPending ? (
          <>
            <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
            Saving…
          </>
        ) : (
          <>
            <Save className="size-3.5" />
            Save changes
          </>
        )}
      </Button>
    </div>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="rounded-full border border-border/60 bg-muted/60 px-1.5 py-px text-[10px] font-semibold tabular-nums text-muted-foreground group-data-[state=active]:border-brand-border/40 group-data-[state=active]:bg-brand-subtle/50 group-data-[state=active]:text-brand-strong">
      {count}
    </span>
  );
}

export function CostGovernanceShell({
  settings,
  status,
  recentActions,
  recentAnomalies,
  catalog,
}: {
  settings: BudgetSettings;
  status: BudgetStatus;
  recentActions: BudgetAction[];
  recentAnomalies: CostAnomaly[];
  catalog: CatalogModel[];
}) {
  const enabled = settings.enabled;
  const [activeTab, setActiveTab] = useState("configuration");
  const [saveActions, setSaveActions] =
    useState<CostGovernanceSaveActions | null>(null);

  const handleSaveActionsChange = useCallback(
    (actions: CostGovernanceSaveActions | null) => {
      setSaveActions(actions);
    },
    [],
  );

  const anomalyCount = recentAnomalies.length;
  const activityCount = recentActions.length;

  const sections: FeatureSectionItem[] = useMemo(
    () => [
      {
        id: "configuration",
        icon: Settings2,
        title: "Configuration",
        description:
          "Budget limit, alert thresholds, and over-budget enforcement policy.",
        bare: true,
        forceMount: true,
        hideWhenInactive: true,
        headerActions: <ConfigurationActions saveActions={saveActions} />,
        content: (
          <div className="flex flex-col gap-6">
            <CostGovernanceForm
              initialSettings={settings}
              catalog={catalog}
              hideStickyFooter
              onSaveActionsChange={handleSaveActionsChange}
            />
            <CostGovernanceAnalyticsNote />
          </div>
        ),
      },
      {
        id: "what-if",
        icon: Calculator,
        title: "What-if",
        description:
          "Estimate cost if a feature’s traffic ran on a different model.",
        bare: true,
        content: <WhatIfPanel catalog={catalog} />,
      },
      {
        id: "anomalies",
        icon: TriangleAlert,
        title: "Anomalies",
        description:
          "Days flagged when spend spiked above your typical average.",
        bare: true,
        navBadge: <CountBadge count={anomalyCount} />,
        headerActions:
          anomalyCount > 0 ? (
            <Badge
              variant="outline"
              className="border-border/60 bg-muted/40 text-[10px] font-semibold text-muted-foreground"
            >
              {anomalyCount} recent
            </Badge>
          ) : undefined,
        content: <RecentAnomalies anomalies={recentAnomalies} embedded />,
      },
      {
        id: "activity",
        icon: Activity,
        title: "Activity",
        description:
          "Threshold alerts, enforcement events, and closed billing periods.",
        bare: true,
        navBadge: <CountBadge count={activityCount} />,
        content: (
          <AlertsBillingPanel recentActions={recentActions} enabled={enabled} />
        ),
      },
    ],
    [
      saveActions,
      settings,
      catalog,
      handleSaveActionsChange,
      enabled,
      recentAnomalies,
      recentActions,
      anomalyCount,
      activityCount,
    ],
  );

  const mobileSaveFooter =
    activeTab === "configuration" && saveActions?.hasChanges ? (
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-brand-border/40 bg-background/95 px-4 py-3 shadow-lg backdrop-blur-md sm:hidden">
        <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="size-2 animate-pulse rounded-full bg-brand" />
            <span className="text-xs font-medium text-muted-foreground">
              Unsaved changes
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saveActions.isPending}
              className="h-8 text-xs"
              onClick={saveActions.onReset}
            >
              Reset
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saveActions.isPending}
              className="h-8 gap-1.5 text-xs"
              onClick={saveActions.onSave}
            >
              {saveActions.isPending ? (
                <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <>
                  <Save className="size-3.5" />
                  Save
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <FeatureSectionShell
      nav="sidebar"
      navAccent="brand"
      navAriaLabel="Cost governance sections"
      value={activeTab}
      onValueChange={setActiveTab}
      defaultSection="configuration"
      overview={
        <CostGovernanceOverview
          settings={settings}
          status={status}
          recentAnomalies={recentAnomalies}
        />
      }
      sections={sections}
      footer={mobileSaveFooter}
    />
  );
}
