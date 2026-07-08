"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  CircleDollarSign,
  DollarSign,
  ShieldAlert,
  CheckCircle2,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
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

    // Anomaly detection is independent of budget enforcement — validate only when on.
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

  // Keep the published save/reset callbacks reading the latest closures via a
  // ref. handleSave is recreated every render and closes over limit/enabled/
  // policy/thresholds/fallbackKey; publishing it directly froze the state at
  // the render the effect last ran (when hasChanges first flipped), so later
  // keystrokes were ignored and Save validated a stale value.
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

  return (
    <div className={cn("flex w-full flex-col", compact ? "gap-5" : "gap-6")}>
      {/* Budget enforcement toggle */}
      <div className="flex items-center justify-between gap-6 rounded-xl border border-border/50 bg-muted/10 px-4 py-3.5 transition-colors sm:px-5">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground shadow-sm">
            <CircleDollarSign className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-tight text-foreground">
              Budget enforcement
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {enabled
                ? "Active — monthly spend limits and alerts are enforced"
                : "Disabled — gateway skips all budget checks and alerts"}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Badge
            variant="outline"
            className={cn(
              "hidden gap-1.5 px-2.5 py-1 text-xs font-medium sm:inline-flex",
              enabled
                ? "border-emerald-200/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
                : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                enabled ? "bg-emerald-500" : "bg-muted-foreground",
              )}
            />
            {enabled ? "Active" : "Inactive"}
          </Badge>
          <Switch
            checked={enabled}
            onCheckedChange={setEnabled}
            aria-label="Enable budget enforcement"
          />
        </div>
      </div>

      {/* Two-column config */}
      <div
        className={cn(
          "grid gap-8 transition-opacity duration-300 lg:grid-cols-2 lg:items-start lg:gap-10",
          !enabled && "pointer-events-none opacity-50",
        )}
      >
        {/* Left: budget limits */}
        <div className="flex flex-col gap-5">
          <ColumnHeader
            icon={DollarSign}
            title="Budget limits"
            badge="Monthly"
            badgeClassName="border-blue-200/60 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/30 dark:text-blue-400"
            description="Spend cap resets at the start of each calendar month"
          />

          <div className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-xl border border-border/50">
            <FieldBlock
              title="Monthly budget"
              description="Maximum AI spend per calendar month (USD)."
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="budget-limit"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Limit (USD)
                </label>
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
                    className="h-10 border-border/60 bg-muted/30 pl-7 font-mono text-sm"
                  />
                </div>
              </div>
            </FieldBlock>

            <FieldBlock
              title="Alert thresholds"
              description="Email admins when spend crosses these % of budget. Each fires once per period."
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
                    className="h-9 shrink-0 px-4 transition-colors"
                  >
                    Add
                  </Button>
                </div>
                {thresholds.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {thresholds.map((t) => (
                      <Badge
                        key={t}
                        variant="secondary"
                        className="gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors"
                      >
                        {t}%
                        <button
                          type="button"
                          onClick={() => removeThreshold(t)}
                          aria-label={`Remove ${t}%`}
                          className="rounded-sm text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <X className="size-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No thresholds yet — add at least one.
                  </p>
                )}
              </div>
            </FieldBlock>
          </div>
        </div>

        {/* Right: enforcement policy */}
        <div className="flex flex-col gap-5">
          <ColumnHeader
            icon={ShieldAlert}
            title="Enforcement policy"
            badge="On exceed"
            badgeClassName="border-brand-border/50 bg-brand-subtle/60 text-brand-strong"
            description="What happens once the organization is over budget"
          />

          <div className="overflow-hidden rounded-xl border border-border/50">
            <div className="flex flex-col gap-4 px-4 py-4 sm:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold tracking-tight text-foreground">
                    Over-budget behavior
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    The request that tips the budget over is always allowed.
                    Later requests follow this policy.
                  </p>
                </div>
                {policy !== "notify_only" ? (
                  <span className="mt-1.5 size-2 shrink-0 rounded-full bg-emerald-500" />
                ) : null}
              </div>

              <PolicyToggle value={policy} onChange={setPolicy} />

              <p className="text-xs leading-relaxed text-muted-foreground">
                {POLICY_HELP[policy]}
              </p>

              {policy === "fallback_model" ? (
                <div className="flex flex-col gap-3 border-t border-border/40 pt-4 animate-in fade-in-0 slide-in-from-top-1 duration-200">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Fallback model
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Over-budget requests are rerouted here. Only providers
                      your organization has configured appear.
                    </p>
                  </div>
                  {catalog.length > 0 ? (
                    <Select value={fallbackKey} onValueChange={setFallbackKey}>
                      <SelectTrigger className="h-9 w-full border-border/60 bg-muted/30">
                        <SelectValue placeholder="Select a fallback model…" />
                      </SelectTrigger>
                      <SelectContent>
                        {(["openai", "anthropic"] as const).map((provider) => {
                          const models = catalog.filter(
                            (m) => m.provider === provider,
                          );
                          if (models.length === 0) return null;
                          return (
                            <SelectGroup key={provider}>
                              <SelectLabel className="text-[10px] font-semibold uppercase tracking-wider">
                                {provider}
                              </SelectLabel>
                              {models.map((m) => {
                                const key = `${m.provider}/${m.model}`;
                                return (
                                  <SelectItem
                                    key={key}
                                    value={key}
                                    className="font-mono text-xs"
                                  >
                                    {m.model}
                                  </SelectItem>
                                );
                              })}
                            </SelectGroup>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Model catalog unavailable.
                    </p>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Cost anomaly detection — independent of budget enforcement */}
      <div className="overflow-hidden rounded-xl border border-border/50">
        <div className="flex items-center justify-between gap-6 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/30 text-muted-foreground">
              <TriangleAlert className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                Cost anomaly detection
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {anomalyEnabled
                  ? "Active — a daily sweep flags days that spike above typical spend"
                  : "Disabled — sudden daily-spend spikes are not detected"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Badge
              variant="outline"
              className={cn(
                "hidden gap-1.5 px-2.5 py-1 text-xs font-medium sm:inline-flex",
                anomalyEnabled
                  ? "border-emerald-200/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
                  : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "size-1.5 rounded-full",
                  anomalyEnabled ? "bg-emerald-500" : "bg-muted-foreground",
                )}
              />
              {anomalyEnabled ? "Active" : "Inactive"}
            </Badge>
            <Switch
              checked={anomalyEnabled}
              onCheckedChange={setAnomalyEnabled}
              aria-label="Enable cost anomaly detection"
            />
          </div>
        </div>

        <div
          className={cn(
            "grid gap-4 border-t border-border/40 bg-muted/10 px-4 py-4 transition-opacity duration-300 sm:grid-cols-2 sm:px-5",
            !anomalyEnabled && "pointer-events-none opacity-50",
          )}
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="anomaly-multiplier"
              className="text-xs font-medium text-muted-foreground"
            >
              Alert threshold (× average)
            </label>
            <div className="relative">
              <Input
                id="anomaly-multiplier"
                type="number"
                min={1}
                step="0.5"
                value={anomalyMultiplier}
                onChange={(e) => setAnomalyMultiplier(e.target.value)}
                className="h-10 border-border/60 bg-background pr-8 font-mono text-sm"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                ×
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Flag days at least this many times your trailing 30-day average.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="anomaly-min-spend"
              className="text-xs font-medium text-muted-foreground"
            >
              Minimum daily spend (USD)
            </label>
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
                className="h-10 border-border/60 bg-background pl-7 font-mono text-sm"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Ignore days below this amount to reduce noise.
            </p>
          </div>
        </div>
      </div>

      {!hideStickyFooter ? (
        <div
          className={cn(
            "sticky bottom-4 flex items-center justify-between gap-4 rounded-lg border bg-background/95 px-5 py-3 shadow-lg backdrop-blur-sm",
            hasChanges
              ? "border-brand-border/60"
              : "border-border/60",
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
              onClick={handleReset}
            >
              Reset
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isPending || !hasChanges}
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

function ColumnHeader({
  icon: Icon,
  title,
  badge,
  badgeClassName,
  description,
}: {
  icon: LucideIcon;
  title: string;
  badge: string;
  badgeClassName?: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <Badge variant="outline" className={cn("text-[10px]", badgeClassName)}>
            {badge}
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}

function FieldBlock({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 bg-card px-4 py-4 sm:px-5">
      <div className="space-y-1">
        <p className="text-sm font-semibold tracking-tight text-foreground">
          {title}
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </div>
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
    <div className="flex w-full overflow-hidden rounded-lg border border-border">
      {POLICY_OPTIONS.map((opt, i) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "flex-1 py-2 text-xs font-medium whitespace-nowrap transition-colors",
            i !== 0 && "border-l border-border",
            value === opt.value
              ? (opt.activeClass ?? "bg-primary text-primary-foreground")
              : "bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
