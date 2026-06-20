"use client";

import { useRef, useState, useTransition } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  CircleDollarSign,
  DollarSign,
  Search,
  ShieldAlert,
  CheckCircle2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  type BudgetSettings,
  type EnforcementPolicy,
} from "@/lib/validations/budget";
import type { CatalogModel } from "../routing-rules/create-rule-dialog";
import { saveBudget } from "./actions";

// ─── option configs ────────────────────────────────────────────────────────

type ActionOption = { value: string; label: string; activeStyle?: string };

const POLICY_OPTIONS: ActionOption[] = [
  { value: "notify_only",    label: "Notify only" },
  { value: "hard_stop",      label: "Hard stop",     activeStyle: "bg-destructive text-white" },
  { value: "fallback_model", label: "Fallback model", activeStyle: "bg-amber-500 text-white dark:bg-amber-600" },
];

const POLICY_HELP: Record<EnforcementPolicy, string> = {
  notify_only:
    "Requests continue normally — alerts are sent but nothing is blocked or rerouted.",
  hard_stop:
    "Over-budget requests are rejected with a 403 budget_exceeded response. The request that tips the budget over is always allowed.",
  fallback_model:
    "Over-budget requests are rerouted to a cheaper fallback model. Falls back to notify-only if the fallback model is unavailable.",
};

// ─── main component ────────────────────────────────────────────────────────

export function CostGovernanceForm({
  initialSettings,
  catalog,
  compact = false,
}: {
  initialSettings: BudgetSettings;
  catalog: CatalogModel[];
  compact?: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [hasChanges, setHasChanges] = useState(false);

  // ── state ─────────────────────────────────────────────────────────────────
  const [enabled,        _setEnabled]      = useState(initialSettings.enabled);
  const [limit,          _setLimit]        = useState(initialSettings.monthly_limit_usd?.toString() ?? "100");
  const [policy,         _setPolicy]       = useState<EnforcementPolicy>(initialSettings.enforcement_policy);
  const [thresholds,     _setThresholds]   = useState<number[]>(
    initialSettings.alert_thresholds.length > 0
      ? [...initialSettings.alert_thresholds]
      : [80, 90, 100],
  );
  const [thresholdDraft, setThresholdDraft] = useState("");
  const [fallbackKey,    _setFallbackKey]  = useState<string>(
    initialSettings.fallback_provider && initialSettings.fallback_model
      ? `${initialSettings.fallback_provider}/${initialSettings.fallback_model}`
      : "",
  );
  const [fallbackPickerOpen, setFallbackPickerOpen] = useState(false);
  const [fallbackSearch, setFallbackSearch] = useState("");
  const fallbackSearchRef = useRef<HTMLInputElement>(null);

  // ── dirty-tracking wrappers ───────────────────────────────────────────────
  function mark<T>(setter: React.Dispatch<React.SetStateAction<T>>) {
    return (v: T | ((prev: T) => T)) => {
      (setter as (v: T | ((prev: T) => T)) => void)(v);
      setHasChanges(true);
    };
  }
  const setEnabled     = mark(_setEnabled);
  const setLimit       = mark(_setLimit);
  const setPolicy      = mark(_setPolicy);
  const setThresholds  = mark(_setThresholds);
  const setFallbackKey = mark(_setFallbackKey);

  // ── helpers ───────────────────────────────────────────────────────────────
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

    startTransition(async () => {
      const result = await saveBudget({
        enabled,
        monthly_limit_usd: monthlyLimit,
        enforcement_policy: policy,
        alert_thresholds: thresholds,
        fallback_provider: fallbackProvider,
        fallback_model: fallbackModel,
      });
      if (result.ok) {
        toast.success("Budget settings saved.");
        setHasChanges(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className={cn("flex w-full flex-col", compact ? "gap-6" : "gap-8")}>

      {/* ── Master toggle ──────────────────────────────────────────────────── */}
      <Card className={cn(
        "border transition-all duration-200",
        enabled
          ? "border-brand-border/70 bg-linear-to-br from-brand-subtle/40 via-background to-background shadow-sm shadow-brand-border/20"
          : "border-border",
      )}>
        <CardContent className="flex items-center justify-between gap-6 py-5">
          <div className="flex items-center gap-4">
            <div className={cn(
              "flex size-10 items-center justify-center rounded-xl border transition-all",
              enabled
                ? "border-brand-border/60 bg-brand-subtle/60 shadow-sm shadow-brand-border/20"
                : "border-border bg-muted",
            )}>
              <CircleDollarSign className={cn(
                "size-5 transition-colors",
                enabled ? "text-brand-strong" : "text-muted-foreground",
              )} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Budget enforcement</p>
              <p className="text-xs text-muted-foreground">
                {enabled
                  ? "Active — monthly spend limits and alerts are enforced"
                  : "Disabled — gateway skips all budget checks and alerts"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
              enabled
                ? "border-emerald-200/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
                : "border-border bg-muted/50 text-muted-foreground",
            )}>
              <span className={cn(
                "size-1.5 rounded-full",
                enabled ? "animate-pulse bg-emerald-500" : "bg-muted-foreground",
              )} />
              {enabled ? "Active" : "Inactive"}
            </span>
            <Switch
              checked={enabled}
              onCheckedChange={setEnabled}
              aria-label="Enable budget enforcement"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Config sections ────────────────────────────────────────────────── */}
      <div
        className={cn(
          "grid gap-8 transition-opacity duration-300",
          !compact && "lg:grid-cols-2 lg:items-start",
          !enabled && "pointer-events-none opacity-50",
        )}
      >
        {/* ── Budget limits ──────────────────────────────────────────────────── */}
        <div className="flex flex-col gap-4">
          <SectionHeader
            icon={DollarSign}
            title="Budget limits"
            subtitle="Monthly spend cap · resets at the start of each calendar month"
            tag="Monthly"
            tagVariant="blue"
          />

          <div className="grid grid-cols-1 gap-4">

            {/* Monthly budget */}
            <Card className="flex flex-col border border-border">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/60 text-muted-foreground">
                    <DollarSign className="size-[18px]" />
                  </div>
                </div>
                <div className="mt-3">
                  <h3 className="text-sm font-semibold text-foreground">Monthly budget</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Maximum AI spend per calendar month (USD). Spend resets on the 1st; historical
                    usage is preserved.
                  </p>
                </div>
              </CardHeader>
              <CardContent className="border-t border-border/40 pt-4">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="budget-limit" className="text-xs font-medium text-muted-foreground">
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
                      className="h-9 pl-6 font-mono text-sm"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Alert thresholds */}
            <Card className="flex flex-col border border-border">
              <CardHeader className="pb-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex size-9 items-center justify-center rounded-xl border border-border/60 bg-muted/60 text-muted-foreground">
                    <Bell className="size-[18px]" />
                  </div>
                </div>
                <div className="mt-3">
                  <h3 className="text-sm font-semibold text-foreground">Alert thresholds</h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Email org admins when spend crosses these percentages of the monthly budget.
                    Each threshold fires once per billing period.
                  </p>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 border-t border-border/40 pt-4">
                <div className="flex gap-2">
                  <Input
                    value={thresholdDraft}
                    onChange={(e) => setThresholdDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); addThreshold(); }
                    }}
                    placeholder="Percentage (1–100)…"
                    type="number"
                    min={1}
                    max={100}
                    className="h-8 flex-1 text-xs"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addThreshold}
                    disabled={thresholdDraft.trim().length === 0}
                    className="h-8 px-3 text-xs"
                  >
                    Add
                  </Button>
                </div>
                {thresholds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {thresholds.map((t) => (
                      <span
                        key={t}
                        className="flex items-center gap-1 rounded-md border border-border/60 bg-muted/50 px-2 py-1 text-xs font-medium text-foreground"
                      >
                        {t}%
                        <button
                          type="button"
                          onClick={() => removeThreshold(t)}
                          aria-label={`Remove ${t}%`}
                          className="ml-0.5 rounded-sm text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <X className="size-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No thresholds yet — add at least one.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* ── Enforcement policy — full width ───────────────────────────────── */}
        <div className="flex flex-col gap-4">
          <SectionHeader
            icon={ShieldAlert}
            title="Enforcement policy"
            subtitle="What the gateway does once the organization is over budget"
            tag="On exceed"
            tagVariant="brand"
          />

          <Card className={cn(
            "flex flex-col overflow-hidden border transition-all duration-200",
            policy !== "notify_only"
              ? "border-l-[3px] border-l-brand shadow-sm shadow-brand-border/15"
              : "border-border",
          )}>
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-2">
                <div className={cn(
                  "flex size-9 items-center justify-center rounded-xl border transition-all",
                  policy !== "notify_only"
                    ? "border-brand-border/50 bg-brand-subtle/50 text-brand-strong"
                    : "border-border/60 bg-muted/60 text-muted-foreground",
                )}>
                  <ShieldAlert className="size-[18px]" />
                </div>
                {policy !== "notify_only" && (
                  <span className="mt-1 size-2 shrink-0 rounded-full bg-emerald-500" />
                )}
              </div>
              <div className="mt-3">
                <h3 className="text-sm font-semibold text-foreground">Over-budget behavior</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  The request that tips the budget over is always allowed. All subsequent requests
                  in the period follow this policy.
                </p>
              </div>
              <div className="mt-4">
                <ActionGroup
                  value={policy}
                  onChange={(v) => setPolicy(v as EnforcementPolicy)}
                  options={POLICY_OPTIONS}
                />
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4 border-t border-border/40 pt-4">
              <p className="text-xs leading-relaxed text-muted-foreground">
                {POLICY_HELP[policy]}
              </p>

              {policy === "fallback_model" && (
                <div className="flex flex-col gap-3 border-t border-border/40 pt-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Fallback model
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Over-budget requests are rerouted here. Only models from providers your
                      organization has configured will appear.
                    </p>
                  </div>
                  {catalog.length > 0 ? (
                    <Popover
                      open={fallbackPickerOpen}
                      onOpenChange={(next) => {
                        setFallbackPickerOpen(next);
                        if (next) {
                          setTimeout(() => fallbackSearchRef.current?.focus(), 15);
                        } else {
                          setFallbackSearch("");
                        }
                      }}
                    >
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          aria-expanded={fallbackPickerOpen}
                          className={cn(
                            "flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent px-2.5 text-xs whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
                            !fallbackKey && "text-muted-foreground",
                          )}
                        >
                          {fallbackKey ? (
                            <span className="truncate font-mono">
                              {fallbackKey.slice(fallbackKey.indexOf("/") + 1)}
                            </span>
                          ) : (
                            <span>Select a fallback model…</span>
                          )}
                          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        className="w-(--radix-popover-trigger-width) p-0"
                        align="start"
                      >
                        {/* Search bar */}
                        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                          <Search className="size-3.5 shrink-0 text-muted-foreground" />
                          <input
                            ref={fallbackSearchRef}
                            value={fallbackSearch}
                            onChange={(e) => setFallbackSearch(e.target.value)}
                            placeholder="Search models…"
                            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                          />
                        </div>
                        {/* Grouped model list */}
                        <div className="max-h-60 overflow-y-auto p-1">
                          {(["openai", "anthropic"] as const)
                            .map((provider) => ({
                              provider,
                              models: catalog.filter(
                                (m) =>
                                  m.provider === provider &&
                                  (!fallbackSearch.trim() ||
                                    m.model
                                      .toLowerCase()
                                      .includes(fallbackSearch.trim().toLowerCase())),
                              ),
                            }))
                            .filter((g) => g.models.length > 0)
                            .map((g) => (
                              <div key={g.provider}>
                                <p className="px-2 pt-1.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  {g.provider}
                                </p>
                                {g.models.map((m) => {
                                  const key = `${m.provider}/${m.model}`;
                                  return (
                                    <button
                                      key={key}
                                      type="button"
                                      onClick={() => {
                                        setFallbackKey(key === fallbackKey ? "" : key);
                                        setFallbackPickerOpen(false);
                                        setFallbackSearch("");
                                      }}
                                      className={cn(
                                        "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-accent hover:text-accent-foreground",
                                        fallbackKey === key && "bg-accent/50",
                                      )}
                                    >
                                      <span className="truncate font-mono">{m.model}</span>
                                      {fallbackKey === key && (
                                        <Check className="size-3.5 shrink-0 text-foreground" />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            ))}
                          {catalog.length > 0 &&
                            !catalog.some((m) =>
                              m.model
                                .toLowerCase()
                                .includes(fallbackSearch.trim().toLowerCase()),
                            ) && (
                              <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                                No models match your search.
                              </p>
                            )}
                        </div>
                      </PopoverContent>
                    </Popover>
                  ) : (
                    <p className="text-xs text-muted-foreground">Model catalog unavailable.</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Sticky save footer ─────────────────────────────────────────────── */}
      <div className={cn(
        "sticky bottom-4 flex items-center justify-between gap-4 rounded-xl border bg-background/95 px-5 py-3 shadow-lg backdrop-blur-sm transition-all duration-300",
        hasChanges
          ? "border-brand-border/60 shadow-brand-border/20"
          : "border-border/60 shadow-black/5",
      )}>
        <div className="flex items-center gap-2.5">
          {hasChanges ? (
            <>
              <span className="size-2 animate-pulse rounded-full bg-brand" />
              <span className="text-xs text-muted-foreground">Unsaved changes</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="size-4 text-emerald-500" />
              <span className="text-xs text-muted-foreground">Settings saved</span>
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
            onClick={() => window.location.reload()}
          >
            Reset
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={isPending || !hasChanges}
            className="h-8 min-w-36 text-xs"
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Saving…
              </span>
            ) : (
              "Save budget settings"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── sub-components ────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  tag,
  tagVariant,
}: {
  icon: React.ElementType;
  title: string;
  subtitle: string;
  tag: string;
  tagVariant: "blue" | "brand";
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50">
        <Icon className="size-4 text-muted-foreground" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-foreground">{title}</h2>
          <span className={cn(
            "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
            tagVariant === "blue"
              ? "border-blue-200/60 bg-blue-50 text-blue-700 dark:border-blue-800/40 dark:bg-blue-950/30 dark:text-blue-400"
              : "border-brand-border/50 bg-brand-subtle/60 text-brand-strong",
          )}>
            {tag}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{subtitle}</p>
      </div>
      <div className="h-px flex-1 bg-border/60" />
    </div>
  );
}

function ActionGroup({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: ActionOption[];
}) {
  return (
    <div className="flex w-full overflow-hidden rounded-lg border border-border">
      {options.map((opt, i) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "flex-1 py-2 text-xs font-medium transition-all whitespace-nowrap",
            i !== 0 && "border-l border-border",
            value === opt.value
              ? (opt.activeStyle ?? "bg-foreground text-background")
              : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
