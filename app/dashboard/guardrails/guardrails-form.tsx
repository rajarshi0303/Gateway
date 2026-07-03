"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  X,
  Shield,
  ShieldAlert,
  Lock,
  Fingerprint,
  Brain,
  Tag,
  CheckCircle2,
  Regex,
  Plus,
  AlertCircle,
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
  MODERATION_CATEGORIES,
  MODERATION_CATEGORY_LABELS,
  MAX_CUSTOM_REGEX_RULES,
  MAX_CUSTOM_REGEX_PATTERN_LEN,
  type CustomRegexAction,
  type CustomRegexRule,
  type GuardrailConfig,
  type GuardrailSettings,
  type ModerationAction,
  type ModerationCategory,
  type PiiAction,
  type PiiType,
  type WarnAction,
} from "@/lib/validations/guardrails";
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

const MODERATION_OPTIONS: ActionOption[] = [
  { value: "disabled", label: "Disabled" },
  { value: "detect", label: "Detect" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

// Custom regex rules toggle per rule (via `enabled`), so there's no "disabled"
// action — a rule is always detect | mask | block.
const CUSTOM_REGEX_OPTIONS: ActionOption[] = [
  { value: "detect", label: "Detect" },
  { value: "mask", label: "Mask", activeStyle: "bg-amber-500 text-white dark:bg-amber-600" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

// ─── main component ────────────────────────────────────────────────────────

export type GuardrailsSaveActions = {
  hasChanges: boolean;
  isPending: boolean;
  onSave: () => void;
  onReset: () => void;
};

export function GuardrailsForm({
  initialSettings,
  hideStickyFooter = false,
  onSaveActionsChange,
}: {
  initialSettings: GuardrailSettings;
  hideStickyFooter?: boolean;
  onSaveActionsChange?: (actions: GuardrailsSaveActions | null) => void;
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
  const [moderationAction, _setModerationAction] = useState<ModerationAction>(
    cfg.content_moderation?.action ?? "disabled",
  );
  const [moderationCategories, _setModerationCategories] = useState<ModerationCategory[]>(
    cfg.content_moderation?.categories ?? [...MODERATION_CATEGORIES],
  );
  const [moderationThreshold, _setModerationThreshold] = useState(
    cfg.content_moderation?.threshold ?? 0.5,
  );
  const [customRegexRules, _setCustomRegexRules] = useState<CustomRegexRule[]>(
    cfg.custom_regex?.rules ?? [],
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
  const setModerationAction = mark(_setModerationAction);
  const setModerationCategories = mark(_setModerationCategories);
  const setModerationThreshold = mark(_setModerationThreshold);
  const setCustomRegexRules = mark(_setCustomRegexRules);

  // ── helpers ───────────────────────────────────────────────────────────────
  function togglePiiType(type: PiiType, checked: boolean) {
    setPiiTypes((prev) => checked ? [...prev, type] : prev.filter((t) => t !== type));
  }
  function toggleModerationCategory(category: ModerationCategory, checked: boolean) {
    setModerationCategories((prev) =>
      checked ? [...prev, category] : prev.filter((c) => c !== category),
    );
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

  function addCustomRegexRule() {
    if (customRegexRules.length >= MAX_CUSTOM_REGEX_RULES) return;
    setCustomRegexRules((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        label: "",
        pattern: "",
        action: "mask",
        enabled: true,
      },
    ]);
  }
  function updateCustomRegexRule(id: string, patch: Partial<CustomRegexRule>) {
    setCustomRegexRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
  }
  function removeCustomRegexRule(id: string) {
    _setCustomRegexRules((prev) => prev.filter((r) => r.id !== id));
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
    if (moderationAction !== "disabled" && moderationCategories.length === 0) {
      toast.error("Select at least one content-moderation category, or disable the guardrail.");
      return;
    }
    config.content_moderation =
      moderationCategories.length > 0 && moderationCategories.length < MODERATION_CATEGORIES.length
        ? {
            action: moderationAction,
            threshold: moderationThreshold,
            categories: moderationCategories as [ModerationCategory, ...ModerationCategory[]],
          }
        : { action: moderationAction, threshold: moderationThreshold };

    // Custom regex rules: validate each rule client-side (backend re-validates,
    // including the ReDoS check) so we fail fast with a clear message.
    const trimmedRules = customRegexRules.map((r) => ({
      ...r,
      label: r.label.trim(),
      flags: r.flags?.trim() ? r.flags.trim() : undefined,
    }));
    for (const rule of trimmedRules) {
      if (!rule.label) {
        toast.error("Every custom regex rule needs a label.");
        return;
      }
      if (!rule.pattern) {
        toast.error(`Custom rule "${rule.label}" needs a pattern.`);
        return;
      }
      if (rule.pattern.length > MAX_CUSTOM_REGEX_PATTERN_LEN) {
        toast.error(`Pattern for "${rule.label}" exceeds ${MAX_CUSTOM_REGEX_PATTERN_LEN} characters.`);
        return;
      }
      if (regexError(rule.pattern, rule.flags)) {
        toast.error(`Pattern for "${rule.label}" is not a valid regular expression.`);
        return;
      }
    }
    if (trimmedRules.length > 0) {
      config.custom_regex = { rules: trimmedRules };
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

  const handleReset = useCallback(() => {
    _setMasterEnabled(initialSettings.enabled);
    _setPiiAction(cfg.pii?.action ?? "disabled");
    _setPiiTypes(cfg.pii?.types ?? [...PII_TYPES]);
    _setInjectionAction(cfg.prompt_injection?.action ?? "disabled");
    _setKeywordAction(cfg.keyword_blocking?.action ?? "disabled");
    _setKeywords(cfg.keyword_blocking?.keywords ?? []);
    setKeywordDraft("");
    _setMaxInputEnabled(!!cfg.max_input_tokens);
    _setMaxInputLimit(cfg.max_input_tokens?.limit?.toString() ?? "20000");
    _setModerationAction(cfg.content_moderation?.action ?? "disabled");
    _setModerationCategories(cfg.content_moderation?.categories ?? [...MODERATION_CATEGORIES]);
    _setModerationThreshold(cfg.content_moderation?.threshold ?? 0.5);
    _setCustomRegexRules(cfg.custom_regex?.rules ?? []);
    setHasChanges(false);
  }, [cfg, initialSettings.enabled]);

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

  const customRegexActive = customRegexRules.some((r) => r.enabled);
  const activeCount = [
    piiAction !== "disabled",
    injectionAction !== "disabled",
    keywordAction !== "disabled",
    maxInputEnabled,
    moderationAction !== "disabled",
    customRegexActive,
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
                  ? `${activeCount} of 6 guardrail${activeCount !== 1 ? "s" : ""} active`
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

            {/* Content moderation */}
            <GuardrailCard
              title="Content Moderation"
              description="Screen requests for hate, violence, sexual, harassment, self-harm, and related unsafe content using OpenAI's moderation classifier."
              isActive={moderationAction !== "disabled"}
              icon={ShieldAlert}
              control={
                <ActionGroup
                  value={moderationAction}
                  onChange={(v) => setModerationAction(v as ModerationAction)}
                  options={MODERATION_OPTIONS}
                />
              }
            >
              {moderationAction !== "disabled" && (
                <div className="flex flex-col gap-4">
                  {/* Threshold */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="guardrail-moderation-threshold"
                        className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                      >
                        Sensitivity threshold
                      </label>
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
                        {moderationThreshold.toFixed(2)}
                      </span>
                    </div>
                    <input
                      id="guardrail-moderation-threshold"
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={moderationThreshold}
                      onChange={(e) => setModerationThreshold(Number(e.target.value))}
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted accent-brand"
                      aria-label="Content moderation sensitivity threshold"
                    />
                    <p className="text-xs text-muted-foreground">
                      A category is flagged when its score is at or above this value. Lower is stricter.
                    </p>
                  </div>

                  {/* Categories */}
                  <div className="flex flex-col gap-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Categories to enforce
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {MODERATION_CATEGORIES.map((category) => (
                        <label
                          key={category}
                          className={cn(
                            "flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all",
                            moderationCategories.includes(category)
                              ? "border-brand-border/60 bg-brand-subtle/40 text-foreground"
                              : "border-border bg-background text-muted-foreground hover:border-brand-border/30 hover:text-foreground",
                          )}
                        >
                          <Checkbox
                            checked={moderationCategories.includes(category)}
                            onCheckedChange={(c) => toggleModerationCategory(category, c === true)}
                            className="size-3"
                          />
                          {MODERATION_CATEGORY_LABELS[category]}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </GuardrailCard>

            {/* Custom regex rules — full width */}
            <GuardrailCard
              title="Custom Regex Rules"
              description="Define your own patterns — Employee IDs, internal project names, API keys, customer numbers, proprietary codes — each with its own action. Runs locally before routing."
              isActive={customRegexActive}
              icon={Regex}
              className="sm:col-span-2"
            >
              <CustomRegexRulesEditor
                rules={customRegexRules}
                onAdd={addCustomRegexRule}
                onUpdate={updateCustomRegexRule}
                onRemove={removeCustomRegexRule}
              />
            </GuardrailCard>

          </div>
        </div>
      </div>

      {/* ── Sticky save footer ─────────────────────────────────────────────── */}
      {!hideStickyFooter ? (
        <div
          className={cn(
            "sticky bottom-4 z-10 flex items-center justify-between gap-4 rounded-xl border bg-background/95 px-5 py-3 shadow-lg backdrop-blur-md transition-all duration-300",
            hasChanges
              ? "border-brand-border/60 shadow-brand-border/20 ring-1 ring-brand-border/20"
              : "border-border/60 shadow-black/5",
          )}
        >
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
      ) : null}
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
  className,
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
  /** Extra classes for the outer Card (e.g. grid column span). */
  className?: string;
}) {
  return (
    <Card className={cn(
      "group flex flex-col overflow-hidden border transition-all duration-200 hover:shadow-sm",
      isActive
        ? "border-l-[3px] border-l-brand shadow-sm shadow-brand-border/15"
        : "border-border hover:border-border/80",
      className,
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

// ─── custom regex rules ──────────────────────────────────────────────────────

/** Compile a pattern; return the error message if it's invalid, else null. */
function regexError(pattern: string, flags?: string): string | null {
  if (!pattern) return null;
  try {
    new RegExp(pattern, flags);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : "Invalid pattern";
  }
}

/** Count matches of a pattern in a sample string (for the live tester). */
function regexMatchCount(
  pattern: string,
  flags: string | undefined,
  sample: string,
): number | null {
  if (!pattern || !sample) return null;
  try {
    const f = flags ?? "";
    const re = new RegExp(pattern, f.includes("g") ? f : `${f}g`);
    return (sample.match(re) ?? []).length;
  } catch {
    return null;
  }
}

/** Preview the [REDACTED_<LABEL>] placeholder a mask rule produces. */
function maskPlaceholder(label: string): string {
  const slug = label
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `[REDACTED_${slug || "CUSTOM"}]`;
}

function CustomRegexRulesEditor({
  rules,
  onAdd,
  onUpdate,
  onRemove,
}: {
  rules: CustomRegexRule[];
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<CustomRegexRule>) => void;
  onRemove: (id: string) => void;
}) {
  const atLimit = rules.length >= MAX_CUSTOM_REGEX_RULES;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Rules{rules.length > 0 ? ` · ${rules.length}/${MAX_CUSTOM_REGEX_RULES}` : ""}
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAdd}
          disabled={atLimit}
          className="h-8 gap-1.5 text-xs"
        >
          <Plus className="size-3.5" />
          Add rule
        </Button>
      </div>

      {rules.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border/70 px-4 py-6 text-center">
          <p className="text-xs text-muted-foreground">
            No custom rules yet. Add one to scan requests for org-specific patterns.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {rules.map((rule) => (
            <CustomRegexRuleRow
              key={rule.id}
              rule={rule}
              onUpdate={(patch) => onUpdate(rule.id, patch)}
              onRemove={() => onRemove(rule.id)}
            />
          ))}
        </div>
      )}

      {atLimit && (
        <p className="text-[11px] text-muted-foreground">
          Rule limit reached ({MAX_CUSTOM_REGEX_RULES}).
        </p>
      )}
    </div>
  );
}

function CustomRegexRuleRow({
  rule,
  onUpdate,
  onRemove,
}: {
  rule: CustomRegexRule;
  onUpdate: (patch: Partial<CustomRegexRule>) => void;
  onRemove: () => void;
}) {
  const [sample, setSample] = useState("");
  const error = regexError(rule.pattern, rule.flags);
  const matchCount = error ? null : regexMatchCount(rule.pattern, rule.flags, sample);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-lg border p-3 transition-colors",
        rule.enabled ? "border-border bg-background" : "border-border/60 bg-muted/30",
      )}
    >
      {/* Row 1: enable + label + remove */}
      <div className="flex items-center gap-3">
        <Switch
          checked={rule.enabled}
          onCheckedChange={(v) => onUpdate({ enabled: v })}
          aria-label={`Enable rule ${rule.label || "(unnamed)"}`}
        />
        <Input
          value={rule.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
          placeholder="Label (e.g. Employee ID)"
          maxLength={64}
          className="h-8 flex-1 text-xs"
          aria-label="Rule label"
        />
        <button
          type="button"
          onClick={onRemove}
          aria-label="Remove rule"
          className="rounded-sm p-1 text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Row 2: pattern + flags */}
      <div className="flex gap-2">
        <Input
          value={rule.pattern}
          onChange={(e) => onUpdate({ pattern: e.target.value })}
          placeholder="Pattern, e.g. EMP-\d{6}"
          maxLength={MAX_CUSTOM_REGEX_PATTERN_LEN}
          spellCheck={false}
          className={cn(
            "h-8 flex-1 font-mono text-xs",
            error && "border-destructive focus-visible:ring-destructive",
          )}
          aria-label="Rule pattern"
          aria-invalid={!!error}
        />
        <Input
          value={rule.flags ?? ""}
          onChange={(e) => onUpdate({ flags: e.target.value })}
          placeholder="flags"
          maxLength={8}
          spellCheck={false}
          className="h-8 w-20 font-mono text-xs"
          aria-label="Rule flags"
        />
      </div>

      {/* Validity line */}
      {error ? (
        <p className="flex items-center gap-1.5 text-[11px] text-destructive">
          <AlertCircle className="size-3 shrink-0" />
          {error}
        </p>
      ) : rule.pattern ? (
        <p className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="size-3 shrink-0" />
          Valid pattern
          {rule.action === "mask" && (
            <span className="ml-1 font-mono text-muted-foreground">
              → {maskPlaceholder(rule.label)}
            </span>
          )}
        </p>
      ) : null}

      {/* Row 3: action */}
      <ActionGroup
        value={rule.action}
        onChange={(v) => onUpdate({ action: v as CustomRegexAction })}
        options={CUSTOM_REGEX_OPTIONS}
      />

      {/* Row 4: live tester */}
      <div className="flex items-center gap-2">
        <Input
          value={sample}
          onChange={(e) => setSample(e.target.value)}
          placeholder="Test a sample string…"
          spellCheck={false}
          className="h-8 flex-1 text-xs"
          aria-label="Test sample for rule"
        />
        <span
          className={cn(
            "shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium tabular-nums",
            matchCount === null
              ? "border-border/60 bg-muted/40 text-muted-foreground"
              : matchCount > 0
                ? "border-emerald-200/60 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
                : "border-border/60 bg-muted/40 text-muted-foreground",
          )}
        >
          {matchCount === null
            ? "—"
            : matchCount > 0
              ? `${matchCount} match${matchCount !== 1 ? "es" : ""}`
              : "no match"}
        </span>
      </div>
    </div>
  );
}
