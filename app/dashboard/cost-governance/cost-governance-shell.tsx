"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CircleDollarSign,
  Calculator,
  Save,
  TriangleAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import {
  FeatureSectionShell,
  type FeatureSectionItem,
} from "@/components/dashboard/feature-section-shell";
import type {
  BudgetAction,
  BudgetSettings,
  BudgetStatus,
  CostAnomaly,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-policies/types";
import { AlertsBillingPanel } from "./alerts-billing-panel";
import { BudgetOverviewPanel } from "./budget-overview-panel";
import { RecentAnomalies } from "./recent-anomalies";
import { WhatIfPanel } from "./what-if-panel";
import {
  CostGovernanceForm,
  type CostGovernanceSaveActions,
} from "./cost-governance-form";

function DisabledSectionNotice({ children }: { children: React.ReactNode }) {
  return (
    <Card className="rounded-lg border-dashed bg-muted/20 py-0 shadow-none">
      <CardContent className="px-5 py-10 text-center">
        <p className="text-sm font-medium text-foreground">
          Budget enforcement is off
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-muted-foreground">
          {children}
        </p>
      </CardContent>
    </Card>
  );
}

function ConfigurationActions({
  saveActions,
}: {
  saveActions: CostGovernanceSaveActions | null;
}) {
  if (!saveActions) return null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={saveActions.isPending || !saveActions.hasChanges}
        className="h-8 text-xs"
        onClick={saveActions.onReset}
      >
        Reset
      </Button>
      <Button
        type="button"
        size="sm"
        disabled={saveActions.isPending || !saveActions.hasChanges}
        className="h-8 gap-1.5 text-xs"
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
            Save
          </>
        )}
      </Button>
    </>
  );
}

function BudgetOverviewActions({ enabled }: { enabled: boolean }) {
  if (!enabled) return null;

  return (
    <>
      <Badge
        variant="outline"
        className="border-emerald-200/60 bg-emerald-50 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
      >
        Live
      </Badge>
      <Badge
        variant="outline"
        className="border-brand-border/50 bg-brand-subtle/60 text-[10px] font-semibold text-brand-strong"
      >
        Daily
      </Badge>
    </>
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
  const [saveActions, setSaveActions] =
    useState<CostGovernanceSaveActions | null>(null);

  const handleSaveActionsChange = useCallback(
    (actions: CostGovernanceSaveActions | null) => {
      setSaveActions(actions);
    },
    [],
  );

  const sections: FeatureSectionItem[] = useMemo(
    () => [
      {
        id: "configuration",
        icon: CircleDollarSign,
        title: "Configuration",
        description:
          "Budget limits, alert thresholds, and over-budget enforcement policy.",
        bare: true,
        headerActions: <ConfigurationActions saveActions={saveActions} />,
        content: (
          <CostGovernanceForm
            initialSettings={settings}
            catalog={catalog}
            hideStickyFooter
            onSaveActionsChange={handleSaveActionsChange}
          />
        ),
      },
      {
        id: "budget-overview",
        icon: BarChart3,
        title: "Budget & forecast",
        description:
          "Live spend, enforcement status, and projected month-end cost for this period.",
        bare: true,
        headerActions: <BudgetOverviewActions enabled={enabled} />,
        content: enabled ? (
          <BudgetOverviewPanel status={status} enabled={enabled} />
        ) : (
          <DisabledSectionNotice>
            Enable budget enforcement in Configuration to track live spend,
            view usage percentages, and see daily spend projections.
          </DisabledSectionNotice>
        ),
      },
      {
        id: "what-if",
        icon: Calculator,
        title: "What-if calculator",
        description:
          "Estimate what a feature's traffic would have cost on a different model, using your recorded usage. A directional estimate, not a quote — token counts are reused as-is across models.",
        bare: true,
        content: <WhatIfPanel catalog={catalog} />,
      },
      {
        id: "anomalies",
        icon: TriangleAlert,
        title: "Anomaly detection",
        description:
          "Flag days whose spend spikes above your typical daily average, and review detected anomalies.",
        bare: true,
        content: <RecentAnomalies anomalies={recentAnomalies} embedded />,
      },
      {
        id: "alerts-billing",
        icon: Activity,
        title: "Alerts & billing",
        description:
          "Threshold alerts, enforcement events, and historical spend by billing period.",
        bare: true,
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
      status,
      recentAnomalies,
      recentActions,
    ],
  );

  return (
    <FeatureSectionShell
      nav="auto"
      navAriaLabel="Cost governance sections"
      sections={sections}
    />
  );
}
