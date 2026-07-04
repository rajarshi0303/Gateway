"use client";

import { useCallback, useState } from "react";
import { ScanSearch } from "lucide-react";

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
import { Save } from "lucide-react";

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

const TAB_COPY: Record<
  HallucinationTab,
  { description: string }
> = {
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
    <>
      <DashboardPageHeader
        icon={ScanSearch}
        title="Hallucination Detection"
        description="Asynchronous LLM-as-a-Judge confidence scoring for sampled responses"
        badge={headerBadge(settings)}
        actions={
          <HallucinationHeaderTabs value={activeTab} onChange={setActiveTab} />
        }
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-1 flex-col gap-6 px-6 py-8 sm:px-8">
          <HallucinationOverview settings={settings} />

          <div className="rounded-lg border border-border/60 bg-card p-6 shadow-sm sm:p-8">
            <div className="mb-6 flex flex-col gap-3 border-b border-border/50 pb-5 sm:flex-row sm:items-start sm:justify-between">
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
        </div>
      </div>
    </>
  );
}
