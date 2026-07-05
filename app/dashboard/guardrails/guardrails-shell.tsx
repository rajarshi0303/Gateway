"use client";

import { useCallback, useMemo, useState } from "react";
import {
  CheckCircle2,
  FlaskConical,
  Save,
  ScrollText,
  Settings2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  FeatureSectionShell,
  type FeatureSectionItem,
} from "@/components/dashboard/feature-section-shell";
import { cn } from "@/lib/utils";
import type {
  GuardrailSettings,
  GuardrailViolationStats,
} from "@/lib/validations/guardrails";
import {
  GuardrailsForm,
  type GuardrailsSaveActions,
} from "./guardrails-form";
import { GuardrailViolationsTable } from "./violations-table";
import { GuardrailsSimulator } from "./guardrails-simulator";
import { GuardrailsOverview } from "./guardrails-overview";

function defaultTab(
  settings: GuardrailSettings,
  stats: GuardrailViolationStats,
): string {
  if (settings.enabled && stats.today > 0) return "violations";
  return "configuration";
}

function ConfigurationActions({
  saveActions,
}: {
  saveActions: GuardrailsSaveActions | null;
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

export function GuardrailsShell({
  settings,
  stats,
}: {
  settings: GuardrailSettings;
  stats: GuardrailViolationStats;
}) {
  const initialTab = useMemo(
    () => defaultTab(settings, stats),
    [settings, stats],
  );
  const [activeTab, setActiveTab] = useState(initialTab);
  const [saveActions, setSaveActions] = useState<GuardrailsSaveActions | null>(
    null,
  );

  const handleSaveActionsChange = useCallback(
    (actions: GuardrailsSaveActions | null) => {
      setSaveActions(actions);
    },
    [],
  );

  const violationsBadge =
    stats.total > 0 ? (
      <span className="rounded-full border border-border/60 bg-muted/60 px-1.5 py-px text-[10px] font-semibold tabular-nums text-muted-foreground group-data-[state=active]:border-brand-border/40 group-data-[state=active]:bg-brand-subtle/50 group-data-[state=active]:text-brand-strong">
        {stats.total}
      </span>
    ) : null;

  const sections: FeatureSectionItem[] = [
    {
      id: "configuration",
      icon: Settings2,
      title: "Configuration",
      description:
        "Enable the engine and configure screening policies — PII, injection, keywords, token limits, moderation, and custom regex.",
      bare: true,
      forceMount: true,
      hideWhenInactive: true,
      headerActions: <ConfigurationActions saveActions={saveActions} />,
      content: (
        <GuardrailsForm
          initialSettings={settings}
          hideStickyFooter
          onSaveActionsChange={handleSaveActionsChange}
        />
      ),
    },
    {
      id: "simulator",
      icon: FlaskConical,
      title: "Simulator",
      description:
        "Paste a prompt to see how your saved guardrails would judge it — a dry run that never hits a provider or records a violation.",
      bare: true,
      content: <GuardrailsSimulator settings={settings} />,
    },
    {
      id: "violations",
      icon: ScrollText,
      title: "Violations",
      description:
        "Recent guardrail actions across API traffic — metadata only, never raw matched content.",
      bare: true,
      navBadge: violationsBadge,
      headerActions:
        stats.total > 0 ? (
          <Badge
            variant="outline"
            className="border-border/60 bg-muted/40 text-[10px] font-semibold text-muted-foreground"
          >
            {stats.total} total
          </Badge>
        ) : undefined,
      content: <GuardrailViolationsTable />,
    },
  ];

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
      navAriaLabel="Guardrails sections"
      value={activeTab}
      onValueChange={setActiveTab}
      defaultSection={initialTab}
      overview={<GuardrailsOverview settings={settings} stats={stats} />}
      sections={sections}
      footer={mobileSaveFooter}
    />
  );
}
