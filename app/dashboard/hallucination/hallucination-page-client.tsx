"use client";

import { useCallback, useState } from "react";
import { ScanSearch, Save } from "lucide-react";

import {
  DashboardPage,
  DashboardPageBody,
  DashboardPageFrame,
} from "@/components/dashboard/page-frame";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import type { HallucinationSettings } from "@/lib/validations/hallucination";
import { headerBadge } from "./hallucination-header";
import {
  HallucinationForm,
  type HallucinationSaveActions,
} from "./hallucination-form";
import { HallucinationEvaluations } from "./hallucination-evaluations";
import {
  HallucinationHeaderTabs,
  type HallucinationTab,
} from "./hallucination-header-tabs";
import {
  HallucinationOverview,
  HallucinationPipelineNote,
} from "./hallucination-overview";

function ConfigurationActions({
  saveActions,
}: {
  saveActions: HallucinationSaveActions | null;
}) {
  if (!saveActions) return null;

  return (
    <div className="flex items-center gap-2">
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
    </div>
  );
}

const TAB_COPY: Record<HallucinationTab, { description: string }> = {
  configuration: {
    description:
      "Enable detection and set the sampling rate for LLM-as-a-Judge scoring.",
  },
  evaluations: {
    description:
      "Confidence scores, risk levels, and judge explanations for sampled responses.",
  },
};

export function HallucinationPageClient({
  settings,
}: {
  settings: HallucinationSettings;
}) {
  const [activeTab, setActiveTab] = useState<HallucinationTab>("configuration");
  const [saveActions, setSaveActions] = useState<HallucinationSaveActions | null>(
    null,
  );

  const handleSaveActionsChange = useCallback(
    (actions: HallucinationSaveActions | null) => {
      setSaveActions(actions);
    },
    [],
  );

  return (
    <DashboardPage>
      <DashboardPageHeader
        icon={ScanSearch}
        title="Hallucination Detection"
        description="Asynchronous LLM-as-a-Judge confidence scoring for sampled responses"
        badge={headerBadge(settings)}
        actions={
          <HallucinationHeaderTabs value={activeTab} onChange={setActiveTab} />
        }
      />

      <DashboardPageBody>
        <DashboardPageFrame width="full" className="gap-6">
          <HallucinationOverview settings={settings} />

          <div className="dashboard-surface rounded-xl border border-border/50 p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-col gap-3 border-b border-border/40 pb-5 sm:flex-row sm:items-start sm:justify-between">
              <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
                {TAB_COPY[activeTab].description}
              </p>
              {activeTab === "configuration" ? (
                <ConfigurationActions saveActions={saveActions} />
              ) : null}
            </div>

            {activeTab === "configuration" ? (
              <div className="flex flex-col gap-6">
                <HallucinationForm
                  initialSettings={settings}
                  hideStickyFooter
                  onSaveActionsChange={handleSaveActionsChange}
                />
                <HallucinationPipelineNote />
              </div>
            ) : (
              <HallucinationEvaluations />
            )}
          </div>
        </DashboardPageFrame>
      </DashboardPageBody>
    </DashboardPage>
  );
}
