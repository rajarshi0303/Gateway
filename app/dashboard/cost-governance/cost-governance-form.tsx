"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Bell,
  CheckCircle2,
  CircleDollarSign,
  DollarSign,
  ShieldAlert,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { ModelCombobox } from "@/components/model-combobox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { DASHBOARD_SURFACE_CLASS } from "@/components/dashboard/surface";
import { cn } from "@/lib/utils";
import type { PlaygroundModelGroup } from "@/app/dashboard/playground/models";
import {
  type BudgetSettings,
  type EnforcementPolicy,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-policies/types";
import { saveBudget } from "./actions";

const POLICY_OPTIONS: {
  value: EnforcementPolicy;
  label: string;
  activeClass?: string;
}[] = [
  { value: "notify_only", label: "Notify only" },
  {
    value: "hard_stop",
    label: "Hard stop",
    activeClass: "bg-destructive text-white",
  },
  {
    value: "fallback_model",
    label: "Fallback model",
    activeClass: "bg-primary text-primary-foreground",
  },
];

const POLICY_HELP: Record<EnforcementPolicy, string> = {
  notify_only:
    "Requests continue normally — alerts are sent but nothing is blocked or rerouted.",
  hard_stop:
    "Over-budget requests are rejected with a 403 budget_exceeded response. The request that tips the budget over is always allowed.",
  fallback_model:
    "Over-budget requests are rerouted to a cheaper fallback model. Falls back to notify-only if the fallback model is unavailable.",
};

const POLICY_STATUS: Record<EnforcementPolicy, string> = {
  notify_only: "Notify",
  hard_stop: "Hard stop",
  fallback_model: "Fallback",
};

function statusBadgeClass(label: string, active: boolean): string {
  const key = label.toLowerCase();
  if (!active || key === "off" || key === "none") {
    return "border-border/60 bg-muted/30 text-muted-foreground";
  }
  if (key === "hard stop" || key === "block") {
    return "border-red-200/70 bg-red-50 text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-400";
  }
  if (key === "warn" || key === "mask") {
    return "border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400";
  }
  return "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400";
}

function statusDotClass(label: string, active: boolean): string {
  const key = label.toLowerCase();
  if (!active || key === "off" || key === "none") {
    return "bg-muted-foreground/50";
  }
  if (key === "hard stop" || key === "block") return "bg-red-500";
  if (key === "warn" || key === "mask") return "bg-amber-500";
  return "bg-emerald-500";
}

export type CostGovernanceSaveActions = {
  hasChanges: boolean;
  isPending: boolean;
  onSave: () => void;
  onReset: () => void;
};

export function CostGovernanceForm({
  initialSettings,
  catalog,
  compact = false,
  hideStickyFooter = false,
  onSaveActionsChange,
}: {
  initialSettings: BudgetSettings;
  catalog: CatalogModel[];
  compact?: boolean;
  hideStickyFooter?: boolean;
  onSaveActionsChange?: (actions: CostGovernanceSaveActions | null) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [hasChanges, setHasChanges] = useState(false);

  const [enabled, _setEnabled] = useState(initialSettings.enabled);
  const [limit, _setLimit] = useState(
    initialSettings.monthly_limit_usd?.toString() ?? "100",
  );
  const [policy, _setPolicy] = useState<EnforcementPolicy>(
    initialSettings.enforcement_policy,
  );
  const [thresholds, _setThresholds] = useState<number[]>(
    initialSettings.alert_thresholds.length > 0
      ? [...initialSettings.alert_thresholds]
      : [80, 90, 100],
  );
  const [thresholdDraft, setThresholdDraft] = useState("");
  const [fallbackKey, _setFallbackKey] = useState<string>(
    initialSettings.fallback_provider && initialSettings.fallback_model
      ? `${initialSettings.fallback_provider}/${initialSettings.fallback_model}`
      : "",
  );
  const [anomalyEnabled, _setAnomalyEnabled] = useState(
    initialSettings.anomaly_enabled,
  );
  const [anomalyMultiplier, _setAnomalyMultiplier] = useState(
    initialSettings.anomaly_threshold_multiplier.toString(),
  );
  const [anomalyMinSpend, _setAnomalyMinSpend] = useState(
    initialSettings.anomaly_min_daily_spend_usd.toString(),
  );

  function mark<T>(setter: React.Dispatch<React.SetStateAction<T>>) {
    return (v: T | ((prev: T) => T)) => {
      (setter as (v: T | ((prev: T) => T)) => void)(v);
      setHasChanges(true);
    };
  }
  const setEnabled = mark(_setEnabled);
  const setLimit = mark(_setLimit);
  const setPolicy = mark(_setPolicy);
  const setThresholds = mark(_setThresholds);
  const setFallbackKey = mark(_setFallbackKey);
  const setAnomalyEnabled = mark(_setAnomalyEnabled);
  const setAnomalyMultiplier = mark(_setAnomalyMultiplier);
  const setAnomalyMinSpend = mark(_setAnomalyMinSpend);

  function addThreshold() {
    const n = Number(thresholdDraft);
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      toast.error("Threshold must be a whole number between 1 and 100.");
      return;
    }
    setThresholds((prev) =>
      prev.includes(n) ? prev : [...prev, n].sort((a, b) => a - b),
    );
    setThresholdDraft("");
  }

  function removeThreshold(value: number) {
    _setThresholds((prev) => prev.filter((t) => t !== value));
    setHasChanges(true);
  }

  function handleSave() {
    let monthlyLimit: number | null = null;
    if (enabled) {
      const n = Number(limit);
      if (!Number.isFinite(n) || n <= 0) {
        toast.error("Monthly budget must be a positive number.");
        return;
      }
      monthlyLimit = n;
    } else if (limit.trim() !== "") {
      const n = Number(limit);
      monthlyLimit = Number.isFinite(n) && n > 0 ? n : null;
    }

    if (thresholds.length === 0) {
      toast.error("Add at least one alert threshold.");
      return;
    }

    let fallbackProvider: string | null = null;
    let fallbackModel: string | null = null;
    if (policy === "fallback_model") {
      if (!fallbackKey) {
        toast.error("Select a fallback model for the Fallback Model policy.");
        return;
      }
      const slash = fallbackKey.indexOf("/");
      fallbackProvider = fallbackKey.slice(0, slash);
      fallbackModel = fallbackKey.slice(slash + 1);
    }

    const multiplier = Number(anomalyMultiplier);
    const minSpend = Number(anomalyMinSpend);
    if (anomalyEnabled) {
      if (!Number.isFinite(multiplier) || multiplier < 1) {
        toast.error("Anomaly threshold must be at least 1× the average.");
        return;
      }
      if (!Number.isFinite(minSpend) || minSpend < 0) {
        toast.error("Minimum daily spend must be zero or more.");
        return;
      }
    }

    startTransition(async () => {
      const result = await saveBudget({
        enabled,
        monthly_limit_usd: monthlyLimit,
        enforcement_policy: policy,
        alert_thresholds: thresholds,
        fallback_provider: fallbackProvider,
        fallback_model: fallbackModel,
        anomaly_enabled: anomalyEnabled,
        anomaly_threshold_multiplier:
          Number.isFinite(multiplier) && multiplier >= 1 ? multiplier : 3,
        anomaly_min_daily_spend_usd:
          Number.isFinite(minSpend) && minSpend >= 0 ? minSpend : 1,
      });
      if (result.ok) {
        toast.success("Budget settings saved.");
        setHasChanges(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  const handleReset = useCallback(() => {
    _setEnabled(initialSettings.enabled);
    _setLimit(initialSettings.monthly_limit_usd?.toString() ?? "100");
    _setPolicy(initialSettings.enforcement_policy);
    _setThresholds(
      initialSettings.alert_thresholds.length > 0
        ? [...initialSettings.alert_thresholds]
        : [80, 90, 100],
    );
    setThresholdDraft("");
    _setFallbackKey(
      initialSettings.fallback_provider && initialSettings.fallback_model
        ? `${initialSettings.fallback_provider}/${initialSettings.fallback_model}`
        : "",
    );
    _setAnomalyEnabled(initialSettings.anomaly_enabled);
    _setAnomalyMultiplier(
      initialSettings.anomaly_threshold_multiplier.toString(),
    );
    _setAnomalyMinSpend(initialSettings.anomaly_min_daily_spend_usd.toString());
    setHasChanges(false);
  }, [initialSettings]);

  const latestRef = useRef({ handleSave, handleReset });
  useEffect(() => {
    latestRef.current = { handleSave, handleReset };
  });

  useEffect(() => {
    if (!onSaveActionsChange) return;
    onSaveActionsChange({
      hasChanges,
      isPending,
      onSave: () => latestRef.current.handleSave(),
      onReset: () => latestRef.current.handleReset(),
    });
    return () => onSaveActionsChange(null);
  }, [hasChanges, isPending, onSaveActionsChange]);

  const fallbackModelGroups = useMemo((): PlaygroundModelGroup[] => {
    const byProvider = new Map<"openai" | "anthropic", string[]>();
    for (const m of catalog) {
      if (m.provider !== "openai" && m.provider !== "anthropic") continue;
      const list = byProvider.get(m.provider) ?? [];
      list.push(m.model);
      byProvider.set(m.provider, list);
    }
    const groups: PlaygroundModelGroup[] = [];
    for (const key of ["openai", "anthropic"] as const) {
      const models = byProvider.get(key);
      if (!models?.length) continue;
      groups.push({
        key,
        provider: key === "openai" ? "OpenAI" : "Anthropic",
        models: models.map((id) => ({ id })),
      });
    }
    return groups;
  }, [catalog]);

  return (
    <div className={cn("flex w-full flex-col", compact ? "gap-6" : "gap-7")}>
      <MasterToggleCard
        icon={CircleDollarSign}
        title="Budget enforcement"
        enabled={enabled}
        enabledLabel="Enforcing"
        idleLabel="Idle"
        enabledDescription="Monthly spend limits and alerts are enforced for this organization"
        idleDescription="Policies below are saved but not enforced until you enable enforcement"
        onToggle={setEnabled}
        ariaLabel="Enable budget enforcement"
      />

      <div
        className={cn(
          "flex flex-col gap-7 transition-all duration-500 ease-out",
          !enabled && "pointer-events-none opacity-40 saturate-50",
        )}
      >
        <section className="flex flex-col gap-5">
          <SectionHeader
            icon={DollarSign}
            title="Budget controls"
            subtitle="Set the monthly cap, alert thresholds, and what happens when spend exceeds the limit."
            badge="Monthly"
          />

          <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
            <ConfigCard
              title="Monthly budget"
              description="Maximum AI spend per calendar month. Resets at the start of each month."
              icon={DollarSign}
              isActive={enabled && Number(limit) > 0}
              statusLabel={enabled ? "Limited" : "Off"}
            >
              <div className="space-y-1.5">
                <FieldLabel htmlFor="budget-limit">Limit (USD)</FieldLabel>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    $
                  </span>
                  <Input
                    id="budget-limit"
                    type="number"
                    min={0}
                    step="1"
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                    className="h-9 border-border/60 bg-muted/30 pl-7 font-mono text-sm"
                  />
                </div>
              </div>
            </ConfigCard>

            <ConfigCard
              title="Alert thresholds"
              description="Email admins when spend crosses these % of budget. Each fires once per period."
              icon={Bell}
              isActive={thresholds.length > 0}
              statusLabel={
                thresholds.length > 0 ? `${thresholds.length} set` : "None"
              }
            >
              <div className="flex flex-col gap-3">
                <div className="flex gap-2">
                  <Input
                    value={thresholdDraft}
                    onChange={(e) => setThresholdDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addThreshold();
                      }
                    }}
                    placeholder="Percentage (1–100)…"
                    type="number"
                    min={1}
                    max={100}
                    className="h-9 flex-1 border-border/60 bg-muted/30 text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addThreshold}
                    disabled={thresholdDraft.trim().length === 0}
                    className="h-9 shrink-0 px-4"
                  >
                    Add
                  </Button>
                </div>
                {thresholds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {thresholds.map((t) => (
                      <span
                        key={t}
                        className="group/tag inline-flex items-center gap-1.5 rounded-md border border-border/50 bg-muted/30 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-border hover:bg-muted/50"
                      >
                        {t}%
                        <button
                          type="button"
                          onClick={() => removeThreshold(t)}
                          aria-label={`Remove ${t}%`}
                          className="rounded-sm text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <X className="size-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border border-dashed border-border/50 px-3 py-2.5 text-xs text-muted-foreground">
                    No thresholds yet — add at least one.
                  </p>
                )}
              </div>
            </ConfigCard>

            <ConfigCard
              className="lg:col-span-2"
              title="Enforcement policy"
              description="What happens once the organization is over budget. The tip-over request is always allowed."
              icon={ShieldAlert}
              isActive={policy !== "notify_only"}
              statusLabel={POLICY_STATUS[policy]}
              control={
                <PolicyToggle value={policy} onChange={setPolicy} />
              }
            >
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {POLICY_HELP[policy]}
                </p>

                {policy === "fallback_model" ? (
                  <div className="space-y-2">
                    <FieldLabel>Fallback model</FieldLabel>
                    <p className="text-[11px] text-muted-foreground">
                      Over-budget requests are rerouted here. Only providers
                      your organization has configured appear.
                    </p>
                    {catalog.length > 0 ? (
                      <ModelCombobox
                        value={fallbackKey}
                        onValueChange={setFallbackKey}
                        modelGroups={fallbackModelGroups}
                        includeAuto={false}
                        valueMode="provider_model"
                        placeholder="Search and select a fallback model…"
                        triggerClassName="h-9 border-border/60 bg-muted/30"
                      />
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Model catalog unavailable — connect a provider key first.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            </ConfigCard>
          </div>
        </section>
      </div>

      {/* Anomaly detection — independent of budget enforcement */}
      <section className="flex flex-col gap-5">
        <SectionHeader
          icon={TriangleAlert}
          title="Anomaly detection"
          subtitle="Independent of budget enforcement — flags unusual daily spend spikes."
          badge="Daily sweep"
        />

        <ConfigCard
          title="Cost anomaly detection"
          description="A daily sweep flags days that spike above your typical spend pattern."
          icon={TriangleAlert}
          isActive={anomalyEnabled}
          statusLabel={anomalyEnabled ? "On" : "Off"}
          topRight={
            <Switch
              checked={anomalyEnabled}
              onCheckedChange={setAnomalyEnabled}
              aria-label="Enable cost anomaly detection"
            />
          }
        >
          {anomalyEnabled ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <FieldLabel htmlFor="anomaly-multiplier">
                  Alert threshold (× average)
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="anomaly-multiplier"
                    type="number"
                    min={1}
                    step="0.5"
                    value={anomalyMultiplier}
                    onChange={(e) => setAnomalyMultiplier(e.target.value)}
                    className="h-9 border-border/60 bg-muted/30 pr-8 font-mono text-sm"
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    ×
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Flag days at least this many times your trailing 30-day average.
                </p>
              </div>

              <div className="space-y-1.5">
                <FieldLabel htmlFor="anomaly-min-spend">
                  Minimum daily spend (USD)
                </FieldLabel>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    $
                  </span>
                  <Input
                    id="anomaly-min-spend"
                    type="number"
                    min={0}
                    step="1"
                    value={anomalyMinSpend}
                    onChange={(e) => setAnomalyMinSpend(e.target.value)}
                    className="h-9 border-border/60 bg-muted/30 pl-7 font-mono text-sm"
                  />
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Ignore days below this amount to reduce noise.
                </p>
              </div>
            </div>
          ) : null}
        </ConfigCard>
      </section>

      {!hideStickyFooter ? (
        <div
          className={cn(
            "sticky bottom-4 z-10 flex items-center justify-between gap-4 rounded-xl border bg-background/95 px-5 py-3.5 shadow-lg backdrop-blur-md transition-all duration-300",
            hasChanges
              ? "border-brand-border/60 shadow-brand-border/20 ring-1 ring-brand-border/20"
              : "border-border/60 shadow-black/5",
          )}
        >
          <div className="flex items-center gap-2.5">
            {hasChanges ? (
              <>
                <span className="size-2 animate-pulse rounded-full bg-brand" />
                <span className="text-xs text-muted-foreground">
                  Unsaved changes
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4 text-emerald-500" />
                <span className="text-xs text-muted-foreground">
                  Settings saved
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isPending || !hasChanges}
              className="h-8 text-xs"
              onClick={handleReset}
            >
              Reset
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isPending || !hasChanges}
              className="h-8 min-w-32 text-xs"
            >
              {isPending ? "Saving…" : "Save budget settings"}
            </Button>
          </div>
        </div>
      ) : hasChanges ? (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-brand" />
          Unsaved changes — use Save above to apply.
        </p>
      ) : null}
    </div>
  );
}

function MasterToggleCard({
  icon: Icon,
  title,
  enabled,
  enabledLabel,
  idleLabel,
  enabledDescription,
  idleDescription,
  onToggle,
  ariaLabel,
}: {
  icon: LucideIcon;
  title: string;
  enabled: boolean;
  enabledLabel: string;
  idleLabel: string;
  enabledDescription: string;
  idleDescription: string;
  onToggle: (v: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <div
      className={cn(
        DASHBOARD_SURFACE_CLASS,
        "rounded-lg transition-all duration-200",
        enabled
          ? "border-brand-border/50 ring-1 ring-brand-border/15"
          : "border-border/50",
      )}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200",
              enabled
                ? "border-brand-border/50 bg-brand-subtle/45 text-brand-strong dark:text-brand"
                : "border-border/60 bg-muted/40 text-muted-foreground",
            )}
          >
            <Icon className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                {title}
              </p>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide",
                  statusBadgeClass(enabled ? "On" : "Off", enabled),
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    statusDotClass(enabled ? "On" : "Off", enabled),
                  )}
                />
                {enabled ? enabledLabel : idleLabel}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {enabled ? enabledDescription : idleDescription}
            </p>
          </div>
        </div>
        <Switch
          checked={enabled}
          onCheckedChange={onToggle}
          aria-label={ariaLabel}
          className="shrink-0"
        />
      </div>
    </div>
  );
}

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  badge,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  badge?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg border border-border/50 bg-muted/40 text-muted-foreground">
            <Icon className="size-3.5" />
          </div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          {badge ? (
            <Badge
              variant="outline"
              className="border-border/60 bg-muted/30 text-[10px] font-medium text-muted-foreground"
            >
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function ConfigCard({
  title,
  description,
  icon: Icon,
  isActive,
  statusLabel,
  topRight,
  control,
  children,
  className,
}: {
  title: string;
  description: string;
  isActive?: boolean;
  statusLabel?: string;
  icon: LucideIcon;
  topRight?: React.ReactNode;
  control?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const active = isActive ?? false;
  const status = statusLabel ?? (active ? "On" : "Off");

  return (
    <div
      className={cn(
        "group/card flex h-full flex-col overflow-hidden border transition-all duration-200",
        DASHBOARD_SURFACE_CLASS,
        "rounded-lg",
        active
          ? "border-brand-border/50 shadow-sm ring-1 ring-brand-border/15"
          : "border-border/50 hover:border-border hover:shadow-md",
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg border transition-all duration-200",
                active
                  ? "border-brand-border/50 bg-brand-subtle/45 text-brand-strong dark:text-brand"
                  : "border-border/60 bg-muted/30 text-muted-foreground group-hover/card:border-border group-hover/card:bg-muted/45",
              )}
            >
              <Icon className="size-[18px]" />
            </div>
            <div className="min-w-0 space-y-1 pt-0.5">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                {title}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 pt-0.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide",
                statusBadgeClass(status, active),
              )}
            >
              <span
                className={cn("size-1.5 rounded-full", statusDotClass(status, active))}
              />
              {status}
            </span>
            {topRight}
          </div>
        </div>

        {control ? <div className="mt-auto">{control}</div> : null}

        {children ? (
          <div
            className={cn(
              "rounded-lg border border-border/45 bg-muted/20 px-3.5 py-3",
              control
                ? "animate-in fade-in-0 slide-in-from-top-1 duration-200"
                : "mt-auto",
            )}
          >
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FieldLabel({
  children,
  htmlFor,
}: {
  children: React.ReactNode;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="text-xs font-medium text-muted-foreground"
    >
      {children}
    </label>
  );
}

function PolicyToggle({
  value,
  onChange,
}: {
  value: EnforcementPolicy;
  onChange: (v: EnforcementPolicy) => void;
}) {
  return (
    <div
      role="group"
      className="inline-flex w-full overflow-hidden rounded-lg border border-border/60 bg-muted/20 p-0.5"
    >
      {POLICY_OPTIONS.map((opt) => {
        const isSelected = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            aria-pressed={isSelected}
            className={cn(
              "flex flex-1 items-center justify-center rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap transition-all duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              isSelected
                ? cn(opt.activeClass ?? "bg-primary text-primary-foreground", "shadow-sm")
                : "text-muted-foreground hover:bg-background/90 hover:text-foreground",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
