"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Activity,
  CircleDollarSign,
  Calculator,
  Save,
  TriangleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  FeatureSectionShell,
  type FeatureSectionItem,
} from "@/components/dashboard/feature-section-shell";
import type {
  BudgetAction,
  BudgetSettings,
  CostAnomaly,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-policies/types";
import { AlertsBillingPanel } from "./alerts-billing-panel";
import { RecentAnomalies } from "./recent-anomalies";
import { WhatIfPanel } from "./what-if-panel";
import {
  CostGovernanceForm,
  type CostGovernanceSaveActions,
} from "./cost-governance-form";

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

export function CostGovernanceShell({
  settings,
  recentActions,
  recentAnomalies,
  catalog,
}: {
  settings: BudgetSettings;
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
