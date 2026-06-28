"use client";

import { useState, useTransition } from "react";
import {
  X,
  Shield,
  DollarSign,
  Lock,
  Fingerprint,
  Brain,
  Tag,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  PII_TYPES,
  PII_TYPE_LABELS,
  type GuardrailConfig,
  type GuardrailSettings,
  type PiiAction,
  type PiiType,
  type WarnAction,
} from "@/lib/validations/guardrails";
import type { CatalogModel } from "../routing-rules/create-rule-dialog";
import { saveGuardrails } from "./actions";

// ─── option configs ────────────────────────────────────────────────────────

const PII_OPTIONS: ActionOption[] = [
  { value: "disabled", label: "Disabled" },
  { value: "detect", label: "Detect" },
  { value: "mask", label: "Mask", activeStyle: "bg-amber-500 text-white dark:bg-amber-600" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

const WARN_OPTIONS: ActionOption[] = [
  { value: "disabled", label: "Disabled" },
  { value: "warn", label: "Warn", activeStyle: "bg-amber-500 text-white dark:bg-amber-600" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

// ─── main component ────────────────────────────────────────────────────────

export function GuardrailsForm({
  initialSettings,
  catalog,
}: {
  initialSettings: GuardrailSettings;
  catalog: CatalogModel[];
}) {
  const cfg = initialSettings.config;
  const [isPending, startTransition] = useTransition();
  const [hasChanges, setHasChanges] = useState(false);

  // ── state ─────────────────────────────────────────────────────────────────
  const [masterEnabled, _setMasterEnabled] = useState(initialSettings.enabled);
  const [piiAction, _setPiiAction] = useState<PiiAction>(cfg.pii?.action ?? "disabled");
  const [piiTypes, _setPiiTypes] = useState<PiiType[]>(cfg.pii?.types ?? [...PII_TYPES]);
  const [injectionAction, _setInjectionAction] = useState<WarnAction>(
    cfg.prompt_injection?.action ?? "disabled",
  );
  const [keywordAction, _setKeywordAction] = useState<WarnAction>(
    cfg.keyword_blocking?.action ?? "disabled",
  );
  const [keywords, _setKeywords] = useState<string[]>(cfg.keyword_blocking?.keywords ?? []);
  const [keywordDraft, setKeywordDraft] = useState("");
  const [maxInputEnabled, _setMaxInputEnabled] = useState(!!cfg.max_input_tokens);
  const [maxInputLimit, _setMaxInputLimit] = useState(
    cfg.max_input_tokens?.limit?.toString() ?? "20000",
  );
  const [maxCostEnabled, _setMaxCostEnabled] = useState(!!cfg.max_cost_per_request);
  const [maxCostLimit, _setMaxCostLimit] = useState(
    cfg.max_cost_per_request?.limit_usd?.toString() ?? "0.50",
  );
  const [costAwareEnabled, _setCostAwareEnabled] = useState(
    !!cfg.max_cost_per_request?.cost_aware_routing,
  );
  const [candidates, _setCandidates] = useState<string[]>(
    cfg.max_cost_per_request?.candidates ?? [],
  );

  // ── dirty-tracking wrappers ───────────────────────────────────────────────
  function mark<T>(setter: React.Dispatch<React.SetStateAction<T>>) {
    return (v: T | ((prev: T) => T)) => {
      (setter as (v: T | ((prev: T) => T)) => void)(v);
      setHasChanges(true);
    };
  }
  const setMasterEnabled = mark(_setMasterEnabled);
  const setPiiAction     = mark(_setPiiAction);
  const setPiiTypes      = mark(_setPiiTypes);
  const setInjectionAction = mark(_setInjectionAction);
  const setKeywordAction = mark(_setKeywordAction);
  const setKeywords      = mark(_setKeywords);
  const setMaxInputEnabled = mark(_setMaxInputEnabled);
  const setMaxInputLimit = mark(_setMaxInputLimit);
  const setMaxCostEnabled  = mark(_setMaxCostEnabled);
  const setMaxCostLimit    = mark(_setMaxCostLimit);
  const setCostAwareEnabled = mark(_setCostAwareEnabled);
  const setCandidates    = mark(_setCandidates);

  // ── helpers ───────────────────────────────────────────────────────────────
  function toggleCandidate(model: string, checked: boolean) {
    setCandidates((prev) => checked ? [...prev, model] : prev.filter((m) => m !== model));
  }
  function togglePiiType(type: PiiType, checked: boolean) {
    setPiiTypes((prev) => checked ? [...prev, type] : prev.filter((t) => t !== type));
  }
  function addKeyword() {
    const value = keywordDraft.trim();
    if (!value) return;
    setKeywords((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setKeywordDraft("");
  }
  function removeKeyword(keyword: string) {
    _setKeywords((prev) => prev.filter((k) => k !== keyword));
    setHasChanges(true);
  }

  function handleSave() {
    const config: GuardrailConfig = {
      pii:
        piiTypes.length > 0 && piiTypes.length < PII_TYPES.length
          ? { action: piiAction, types: piiTypes as [PiiType, ...PiiType[]] }
          : { action: piiAction },
      prompt_injection: { action: injectionAction },
      keyword_blocking: { action: keywordAction, keywords },
    };
    if (maxInputEnabled) {
      const n = Number(maxInputLimit);
      if (!Number.isInteger(n) || n <= 0) {
        toast.error("Maximum allowed input tokens must be a positive whole number.");
        return;
      }
      config.max_input_tokens = { limit: n };
    }
    if (maxCostEnabled) {
      const n = Number(maxCostLimit);
      if (!Number.isFinite(n) || n <= 0) {
        toast.error("Max cost per request must be a positive number.");
        return;
      }
      config.max_cost_per_request = { limit_usd: n };
      if (costAwareEnabled) {
        config.max_cost_per_request.cost_aware_routing = true;
        if (candidates.length > 0) {
          config.max_cost_per_request.candidates = candidates as [string, ...string[]];
        }
      }
    }
    startTransition(async () => {
      const result = await saveGuardrails({ enabled: masterEnabled, config });
      if (result.ok) {
        toast.success("Guardrails saved successfully.");
        setHasChanges(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  const activeCount = [
    piiAction !== "disabled",
    injectionAction !== "disabled",
    keywordAction !== "disabled",
    maxInputEnabled,
    maxCostEnabled,
  ].filter(Boolean).length;

  return (
    <div className="flex w-full flex-col gap-8">

      {/* ── Master toggle ──────────────────────────────────────────────────── */}
      <Card className={cn(
        "relative overflow-hidden border transition-all duration-200",
        masterEnabled
          ? "border-brand-border/70 bg-linear-to-br from-brand-subtle/40 via-background to-background shadow-sm shadow-brand-border/20"
          : "border-border",
      )}>
        {masterEnabled ? (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-brand-border/50 to-transparent" />
        ) : null}
        <CardContent className="flex items-center justify-between gap-6 py-5">
          <div className="flex items-center gap-4">
            <div className={cn(
              "flex size-10 items-center justify-center rounded-xl border transition-all",
              masterEnabled
                ? "border-brand-border/60 bg-brand-subtle/60 shadow-sm shadow-brand-border/20"
                : "border-border bg-muted",
            )}>
              <Shield className={cn(
                "size-5 transition-colors",
                masterEnabled ? "text-brand-strong" : "text-muted-foreground",
              )} />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Guardrail engine</p>
              <p className="text-xs text-muted-foreground">
                {masterEnabled
                  ? `${activeCount} of 5 guardrail${activeCount !== 1 ? "s" : ""} active`
                  : "Disabled — gateway processes all requests without filtering"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={cn(
              "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all",
              masterEnabled
                ? "border-emerald-200/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
                : "border-border bg-muted/50 text-muted-foreground",
            )}>
              <span className={cn(
                "size-1.5 rounded-full",
                masterEnabled ? "animate-pulse bg-emerald-500" : "bg-muted-foreground",
              )} />
              {masterEnabled ? "Active" : "Inactive"}
            </span>
            <Switch
              checked={masterEnabled}
              onCheckedChange={setMasterEnabled}
              aria-label="Enable guardrails"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── Guardrail sections ─────────────────────────────────────────────── */}
      <div className={cn(
        "flex flex-col gap-8 transition-opacity duration-300",
        !masterEnabled && "pointer-events-none opacity-50",
      )}>

        {/* ── Safety layer — 2-column grid ───────────────────────────────────── */}
        <div className="flex flex-col gap-4">
          <SectionHeader
            icon={Shield}
            title="Safety layer"
            subtitle="Input screening · run before every routing decision"
            tag="Before routing"
            tagVariant="blue"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

            {/* PII detection */}
            <GuardrailCard
              title="PII Detection"
              description="Detect emails, phone numbers, SSNs, credit cards, and IP addresses in requests and responses."
              isActive={piiAction !== "disabled"}
              icon={Fingerprint}
              control={
                <ActionGroup
                  value={piiAction}
                  onChange={(v) => setPiiAction(v as PiiAction)}
                  options={PII_OPTIONS}
                />
              }
            >
              {piiAction !== "disabled" && (
                <div className="flex flex-col gap-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Types to scan
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {PII_TYPES.map((type) => (
                      <label
                        key={type}
                        className={cn(
                          "flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all",
                          piiTypes.includes(type)
                            ? "border-brand-border/60 bg-brand-subtle/40 text-foreground"
                            : "border-border bg-background text-muted-foreground hover:border-brand-border/30 hover:text-foreground",
                        )}
                      >
                        <Checkbox
                          checked={piiTypes.includes(type)}
                          onCheckedChange={(c) => togglePiiType(type, c === true)}
                          className="size-3"
                        />
                        {PII_TYPE_LABELS[type]}
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </GuardrailCard>

            {/* Prompt injection */}
            <GuardrailCard
              title="Prompt Injection"
              description='Detect jailbreak attempts and instruction-override patterns — e.g. "ignore previous instructions" or "reveal the system prompt".'
              isActive={injectionAction !== "disabled"}
              icon={Brain}
              control={
                <ActionGroup
                  value={injectionAction}
                  onChange={(v) => setInjectionAction(v as WarnAction)}
                  options={WARN_OPTIONS}
                />
              }
            />

            {/* Keyword blocking */}
            <GuardrailCard
              title="Keyword Blocking"
              description="Warn on or block requests containing your organization's restricted keywords. Matched case-insensitively."
              isActive={keywordAction !== "disabled"}
              icon={Tag}
              control={
                <ActionGroup
                  value={keywordAction}
                  onChange={(v) => setKeywordAction(v as WarnAction)}
                  options={WARN_OPTIONS}
                />
              }
            >
              {keywordAction !== "disabled" && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="guardrail-keywords"
                      className="text-xs font-semibold text-foreground"
                    >
                      Blocked keywords
                    </label>
                    {keywords.length > 0 && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        {keywords.length} added
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      id="guardrail-keywords"
                      value={keywordDraft}
                      onChange={(e) => setKeywordDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") { e.preventDefault(); addKeyword(); }
                      }}
                      placeholder="Add keyword, press Enter…"
                      className="h-8 flex-1 text-xs"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addKeyword}
                      disabled={keywordDraft.trim().length === 0}
                      className="h-8 px-3 text-xs"
                    >
                      Add
                    </Button>
                  </div>
                  {keywords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {keywords.map((keyword) => (
                        <span
                          key={keyword}
                          className="flex items-center gap-1 rounded-md border border-border/60 bg-muted/50 px-2 py-1 text-xs font-medium text-foreground"
                        >
                          {keyword}
                          <button
                            type="button"
                            onClick={() => removeKeyword(keyword)}
                            aria-label={`Remove ${keyword}`}
                            className="ml-0.5 rounded-sm text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      No keywords yet.
                    </p>
                  )}
                </div>
              )}
            </GuardrailCard>

            {/* Maximum allowed input tokens */}
            <GuardrailCard
              title="Maximum Allowed Input Tokens"
              description="Hard limit: reject requests whose estimated input token count exceeds this value before any provider call is made."
              isActive={maxInputEnabled}
              icon={Lock}
              topRight={
                <Switch
                  checked={maxInputEnabled}
                  onCheckedChange={setMaxInputEnabled}
                  aria-label="Enable maximum allowed input tokens"
                />
              }
            >
              {maxInputEnabled && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="guardrail-max-input"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Token limit
                    </label>
                    <Input
                      id="guardrail-max-input"
                      type="number"
                      min={1}
                      step={1}
                      value={maxInputLimit}
                      onChange={(e) => setMaxInputLimit(e.target.value)}
                      className="h-9 w-full font-mono text-sm"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Requests over this limit are rejected before routing.
                  </p>
                </div>
              )}
            </GuardrailCard>

          </div>
        </div>

        {/* ── Usage & cost — full width ──────────────────────────────────────── */}
        <div className="flex flex-col gap-4">
          <SectionHeader
            icon={DollarSign}
            title="Usage & cost"
            subtitle="Budget enforcement · run after model selection"
            tag="After routing"
            tagVariant="brand"
          />

          <GuardrailCard
            title="Max Cost Per Request"
            description="Estimate the request cost using the selected model's pricing and reject it if it exceeds the threshold (USD)."
            isActive={maxCostEnabled}
            icon={DollarSign}
            topRight={
              <Switch
                checked={maxCostEnabled}
                onCheckedChange={setMaxCostEnabled}
                aria-label="Enable max cost per request"
              />
            }
          >
            {maxCostEnabled && (
              <div className="flex flex-col gap-5">
                <div className="flex items-end gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="guardrail-max-cost"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Cost limit (USD)
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        $
                      </span>
                      <Input
                        id="guardrail-max-cost"
                        type="number"
                        min={0}
                        step="0.01"
                        value={maxCostLimit}
                        onChange={(e) => setMaxCostLimit(e.target.value)}
                        className="h-9 w-36 pl-6 font-mono text-sm"
                      />
                    </div>
                  </div>
                  <p className="pb-2.5 text-xs text-muted-foreground">per individual request</p>
                </div>

                {/* Cost-aware routing */}
                <div className={cn(
                  "rounded-xl border p-4 transition-all duration-200",
                  costAwareEnabled
                    ? "border-brand-border/50 bg-brand-subtle/20"
                    : "border-border/50 bg-muted/20",
                )}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Zap className="size-3.5 text-brand-strong" />
                        <p className="text-sm font-semibold text-foreground">Cost-aware routing</p>
                        <span className="rounded-full border border-brand-border/50 bg-brand-subtle px-2 py-0.5 text-[10px] font-semibold text-brand-strong">
                          Smart
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        Instead of blocking an over-limit{" "}
                        <code className="rounded bg-muted px-1 font-mono text-[11px]">
                          model: &quot;auto&quot;
                        </code>{" "}
                        request, automatically select the best model that fits under the limit — ranked by
                        quality, cost, and latency. Explicitly-named models are never swapped.
                      </p>
                    </div>
                    <Switch
                      checked={costAwareEnabled}
                      onCheckedChange={setCostAwareEnabled}
                      aria-label="Enable cost-aware routing"
                    />
                  </div>

                  {costAwareEnabled && (
                    <div className="mt-4 flex flex-col gap-3 border-t border-border/40 pt-4">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Candidate models
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Models the gateway may fall back to. Leave all unchecked to consider every configured model.
                        </p>
                      </div>
                      {catalog.length > 0 ? (
                        <div className="max-h-56 overflow-y-auto rounded-lg border border-border/60">
                          {(["openai", "anthropic"] as const)
                            .filter((p) => catalog.some((m) => m.provider === p))
                            .map((provider) => (
                              <div key={provider}>
                                <div className="sticky top-0 border-b border-border/40 bg-muted/60 px-3 py-1.5 backdrop-blur-sm">
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                                    {provider}
                                  </span>
                                </div>
                                {catalog
                                  .filter((m) => m.provider === provider)
                                  .map((m) => (
                                    <label
                                      key={`${m.provider}/${m.model}`}
                                      className={cn(
                                        "flex cursor-pointer items-center gap-2.5 border-b border-border/30 px-3 py-2 text-xs last:border-0 transition-colors hover:bg-muted/40",
                                        candidates.includes(m.model) && "bg-brand-subtle/20",
                                      )}
                                    >
                                      <Checkbox
                                        checked={candidates.includes(m.model)}
                                        onCheckedChange={(c) => toggleCandidate(m.model, c === true)}
                                        className="size-3.5 shrink-0"
                                      />
                                      <span className="min-w-0 flex-1 truncate font-mono font-medium text-foreground">
                                        {m.model}
                                      </span>
                                    </label>
                                  ))}
                              </div>
                            ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Model catalog unavailable — all configured models will be considered.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </GuardrailCard>
        </div>
      </div>

      {/* ── Sticky save footer ─────────────────────────────────────────────── */}
      <div className={cn(
        "sticky bottom-4 z-10 flex items-center justify-between gap-4 rounded-xl border bg-background/95 px-5 py-3 shadow-lg backdrop-blur-md transition-all duration-300",
        hasChanges
          ? "border-brand-border/60 shadow-brand-border/20 ring-1 ring-brand-border/20"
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
            className="h-8 min-w-32 text-xs"
          >
            {isPending ? (
              <span className="flex items-center gap-2">
                <span className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Saving…
              </span>
            ) : (
              "Save guardrails"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── sub-components ────────────────────────────────────────────────────────

type ActionOption = { value: string; label: string; activeStyle?: string };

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

/**
 * Premium guardrail card — used in both grid (2-col) and full-width contexts.
 *
 * Layout:
 *   CardHeader
 *     [icon]          [topRight: Switch or status dot]
 *     Title
 *     Description
 *     [control: full-width ActionGroup, if provided]
 *   CardContent (only when children present)
 *     expanded config (PII types, keywords, token input…)
 */
function GuardrailCard({
  title,
  description,
  isActive,
  icon: Icon,
  topRight,
  control,
  children,
}: {
  title: string;
  description: string;
  isActive: boolean;
  icon: React.ElementType;
  /** Switch (for toggle-based cards) placed at top-right of card */
  topRight?: React.ReactNode;
  /** Full-width ActionGroup rendered below the description */
  control?: React.ReactNode;
  /** Expanded config area; only rendered when truthy */
  children?: React.ReactNode;
}) {
  return (
    <Card className={cn(
      "group flex flex-col overflow-hidden border transition-all duration-200 hover:shadow-sm",
      isActive
        ? "border-l-[3px] border-l-brand shadow-sm shadow-brand-border/15"
        : "border-border hover:border-border/80",
    )}>
      <CardHeader className="pb-4">
        {/* Icon row */}
        <div className="flex items-start justify-between gap-2">
          <div className={cn(
            "flex size-9 items-center justify-center rounded-xl border transition-all",
            isActive
              ? "border-brand-border/50 bg-brand-subtle/50 text-brand-strong"
              : "border-border/60 bg-muted/60 text-muted-foreground",
          )}>
            <Icon className="size-[18px]" />
          </div>
          {/* top-right slot: Switch or active dot */}
          <div className="flex items-center gap-2 pt-1">
            {isActive && !topRight && (
              <span className="size-2 rounded-full bg-emerald-500" />
            )}
            {topRight}
          </div>
        </div>

        {/* Title + description */}
        <div className="mt-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{title}</h3>
            {isActive && topRight && (
              <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" />
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>

        {/* Full-width action control */}
        {control && <div className="mt-4">{control}</div>}
      </CardHeader>

      {children && (
        <CardContent className="border-t border-border/40 pt-4">
          {children}
        </CardContent>
      )}
    </Card>
  );
}

/** Full-width segmented button group that replaces the old dropdown selects. */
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
          aria-pressed={value === opt.value}
          className={cn(
            "flex-1 py-2 text-xs font-medium transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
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
