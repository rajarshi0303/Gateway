"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
  Shield,
  ShieldAlert,
  Lock,
  Fingerprint,
  Brain,
  Tag,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
import {
  ActionGroup,
  ChipToggle,
  CustomRegexSection,
  FieldLabel,
  GuardrailCard,
  KeywordInput,
  MasterEngineCard,
  PolicyGrid,
  regexError,
  SectionHeader,
  ThresholdSlider,
  type ActionOption,
} from "./guardrails-form-ui";

const PII_OPTIONS: ActionOption[] = [
  { value: "disabled", label: "Off" },
  { value: "detect", label: "Detect" },
  { value: "mask", label: "Mask", activeStyle: "bg-amber-500 text-white dark:bg-amber-600" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

const WARN_OPTIONS: ActionOption[] = [
  { value: "disabled", label: "Off" },
  { value: "warn", label: "Warn", activeStyle: "bg-amber-500 text-white dark:bg-amber-600" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

const MODERATION_OPTIONS: ActionOption[] = [
  { value: "disabled", label: "Off" },
  { value: "detect", label: "Detect" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

const CUSTOM_REGEX_OPTIONS: ActionOption[] = [
  { value: "detect", label: "Detect" },
  { value: "mask", label: "Mask", activeStyle: "bg-amber-500 text-white dark:bg-amber-600" },
  { value: "block", label: "Block", activeStyle: "bg-destructive text-white" },
];

function actionStatusLabel(action: string, enabled = true): string {
  if (!enabled || action === "disabled") return "Off";
  return action.charAt(0).toUpperCase() + action.slice(1);
}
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

  function mark<T>(setter: React.Dispatch<React.SetStateAction<T>>) {
    return (v: T | ((prev: T) => T)) => {
      (setter as (v: T | ((prev: T) => T)) => void)(v);
      setHasChanges(true);
    };
  }
  const setMasterEnabled = mark(_setMasterEnabled);
  const setPiiAction = mark(_setPiiAction);
  const setPiiTypes = mark(_setPiiTypes);
  const setInjectionAction = mark(_setInjectionAction);
  const setKeywordAction = mark(_setKeywordAction);
  const setKeywords = mark(_setKeywords);
  const setMaxInputEnabled = mark(_setMaxInputEnabled);
  const setMaxInputLimit = mark(_setMaxInputLimit);
  const setModerationAction = mark(_setModerationAction);
  const setModerationCategories = mark(_setModerationCategories);
  const setModerationThreshold = mark(_setModerationThreshold);
  const setCustomRegexRules = mark(_setCustomRegexRules);

  function togglePiiType(type: PiiType, checked: boolean) {
    setPiiTypes((prev) => (checked ? [...prev, type] : prev.filter((t) => t !== type)));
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

  function addCustomRegexRule(seed?: Partial<CustomRegexRule>) {
    if (customRegexRules.length >= MAX_CUSTOM_REGEX_RULES) return;
    setCustomRegexRules((prev) => [
      ...prev,
      {
        id: seed?.id ?? crypto.randomUUID(),
        label: seed?.label ?? "",
        pattern: seed?.pattern ?? "",
        action: seed?.action ?? "mask",
        enabled: seed?.enabled ?? true,
        flags: seed?.flags,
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
  function duplicateCustomRegexRule(id: string) {
    if (customRegexRules.length >= MAX_CUSTOM_REGEX_RULES) return;
    const source = customRegexRules.find((r) => r.id === id);
    if (!source) return;
    setCustomRegexRules((prev) => [
      ...prev,
      {
        ...source,
        id: crypto.randomUUID(),
        label: source.label ? `${source.label} (copy)` : "",
      },
    ]);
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

  return (
    <div className="flex w-full flex-col gap-7">
      <MasterEngineCard
        enabled={masterEnabled}
        onToggle={setMasterEnabled}
      />

      <div
        className={cn(
          "flex flex-col gap-7 transition-all duration-500 ease-out",
          !masterEnabled && "pointer-events-none opacity-40 saturate-50",
        )}
      >
        <section className="flex flex-col gap-5">
          <SectionHeader
            icon={Shield}
            title="Screening policies"
            subtitle="Choose how each check behaves before routing — detect, warn, mask, or block."
            badge="Pre-routing"
          />

          <PolicyGrid>
            <GuardrailCard
              title="PII Detection"
              description="Emails, phones, SSNs, credit cards, and IPs in requests and responses."
              icon={Fingerprint}
              isActive={piiAction !== "disabled"}
              statusLabel={actionStatusLabel(piiAction)}
              control={
                <ActionGroup
                  value={piiAction}
                  onChange={(v) => setPiiAction(v as PiiAction)}
                  options={PII_OPTIONS}
                />
              }
            >
              {piiAction !== "disabled" ? (
                <div className="space-y-2.5">
                  <FieldLabel>Types to scan</FieldLabel>
                  <div className="flex flex-wrap gap-1.5">
                    {PII_TYPES.map((type) => (
                      <ChipToggle
                        key={type}
                        label={PII_TYPE_LABELS[type]}
                        checked={piiTypes.includes(type)}
                        onCheckedChange={(c) => togglePiiType(type, c)}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </GuardrailCard>

            <GuardrailCard
              title="Prompt Injection"
              description='Jailbreak attempts like "ignore previous instructions" or system-prompt leaks.'
              icon={Brain}
              isActive={injectionAction !== "disabled"}
              statusLabel={actionStatusLabel(injectionAction)}
              control={
                <ActionGroup
                  value={injectionAction}
                  onChange={(v) => setInjectionAction(v as WarnAction)}
                  options={WARN_OPTIONS}
                />
              }
            />

            <GuardrailCard
              title="Keyword Blocking"
              description="Warn or block requests that contain restricted org keywords."
              icon={Tag}
              isActive={keywordAction !== "disabled"}
              statusLabel={actionStatusLabel(keywordAction)}
              control={
                <ActionGroup
                  value={keywordAction}
                  onChange={(v) => setKeywordAction(v as WarnAction)}
                  options={WARN_OPTIONS}
                />
              }
            >
              {keywordAction !== "disabled" ? (
                <KeywordInput
                  id="guardrail-keywords"
                  draft={keywordDraft}
                  onDraftChange={setKeywordDraft}
                  onAdd={addKeyword}
                  keywords={keywords}
                  onRemove={removeKeyword}
                />
              ) : null}
            </GuardrailCard>

            <GuardrailCard
              title="Input Token Limit"
              description="Reject oversized prompts before any provider call."
              icon={Lock}
              isActive={maxInputEnabled}
              statusLabel={maxInputEnabled ? "Limited" : "Off"}
              topRight={
                <Switch
                  checked={maxInputEnabled}
                  onCheckedChange={setMaxInputEnabled}
                  aria-label="Enable maximum allowed input tokens"
                />
              }
            >
              {maxInputEnabled ? (
                <div className="space-y-1.5">
                  <FieldLabel htmlFor="guardrail-max-input">
                    Token limit
                  </FieldLabel>
                  <Input
                    id="guardrail-max-input"
                    type="number"
                    min={1}
                    step={1}
                    value={maxInputLimit}
                    onChange={(e) => setMaxInputLimit(e.target.value)}
                    className="h-9 border-border/60 bg-muted/30 font-mono text-sm"
                  />
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    Over-limit requests fail before routing.
                  </p>
                </div>
              ) : null}
            </GuardrailCard>

            <GuardrailCard
              className="lg:col-span-2"
              title="Content Moderation"
              description="Hate, violence, sexual content, harassment, and self-harm via OpenAI moderation."
              icon={ShieldAlert}
              isActive={moderationAction !== "disabled"}
              statusLabel={actionStatusLabel(moderationAction)}
              control={
                <ActionGroup
                  value={moderationAction}
                  onChange={(v) => setModerationAction(v as ModerationAction)}
                  options={MODERATION_OPTIONS}
                />
              }
            >
              {moderationAction !== "disabled" ? (
                <div className="grid gap-5 lg:grid-cols-2">
                  <ThresholdSlider
                    id="guardrail-moderation-threshold"
                    value={moderationThreshold}
                    onChange={setModerationThreshold}
                    hint="Flagged when a category score meets or exceeds this value. Lower is stricter."
                  />
                  <div className="space-y-2.5">
                    <FieldLabel>Categories to enforce</FieldLabel>
                    <div className="flex flex-wrap gap-1.5">
                      {MODERATION_CATEGORIES.map((category) => (
                        <ChipToggle
                          key={category}
                          label={MODERATION_CATEGORY_LABELS[category]}
                          checked={moderationCategories.includes(category)}
                          onCheckedChange={(c) =>
                            toggleModerationCategory(category, c)
                          }
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </GuardrailCard>
          </PolicyGrid>
        </section>

        <CustomRegexSection
          rules={customRegexRules}
          isActive={customRegexActive}
          onAdd={addCustomRegexRule}
          onUpdate={updateCustomRegexRule}
          onRemove={removeCustomRegexRule}
          onDuplicate={duplicateCustomRegexRule}
          actionOptions={CUSTOM_REGEX_OPTIONS}
        />
      </div>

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
