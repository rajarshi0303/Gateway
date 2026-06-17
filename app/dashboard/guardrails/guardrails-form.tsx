"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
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

export function GuardrailsForm({
  initialSettings,
  catalog,
}: {
  initialSettings: GuardrailSettings;
  catalog: CatalogModel[];
}) {
  const cfg = initialSettings.config;
  const [isPending, startTransition] = useTransition();

  const [masterEnabled, setMasterEnabled] = useState(initialSettings.enabled);

  // Safety guardrails
  const [piiAction, setPiiAction] = useState<PiiAction>(cfg.pii?.action ?? "disabled");
  const [piiTypes, setPiiTypes] = useState<PiiType[]>(cfg.pii?.types ?? [...PII_TYPES]);
  const [injectionAction, setInjectionAction] = useState<WarnAction>(
    cfg.prompt_injection?.action ?? "disabled",
  );
  const [keywordAction, setKeywordAction] = useState<WarnAction>(
    cfg.keyword_blocking?.action ?? "disabled",
  );
  const [keywords, setKeywords] = useState<string[]>(
    cfg.keyword_blocking?.keywords ?? [],
  );
  const [keywordDraft, setKeywordDraft] = useState("");
  const [maxInputEnabled, setMaxInputEnabled] = useState(!!cfg.max_input_tokens);
  const [maxInputLimit, setMaxInputLimit] = useState(
    cfg.max_input_tokens?.limit?.toString() ?? "20000",
  );

  // Usage guardrails
  const [maxCostEnabled, setMaxCostEnabled] = useState(!!cfg.max_cost_per_request);
  const [maxCostLimit, setMaxCostLimit] = useState(
    cfg.max_cost_per_request?.limit_usd?.toString() ?? "0.50",
  );
  // Cost-aware routing — opt-in sub-setting of max cost per request. Candidates
  // empty = let the gateway use all configured models (catalog default).
  const [costAwareEnabled, setCostAwareEnabled] = useState(
    !!cfg.max_cost_per_request?.cost_aware_routing,
  );
  const [candidates, setCandidates] = useState<string[]>(
    cfg.max_cost_per_request?.candidates ?? [],
  );

  function toggleCandidate(model: string, checked: boolean) {
    setCandidates((prev) =>
      checked ? [...prev, model] : prev.filter((m) => m !== model),
    );
  }

  function togglePiiType(type: PiiType, checked: boolean) {
    setPiiTypes((prev) =>
      checked ? [...prev, type] : prev.filter((t) => t !== type),
    );
  }

  function addKeyword() {
    const value = keywordDraft.trim();
    if (!value) return;
    setKeywords((prev) => (prev.includes(value) ? prev : [...prev, value]));
    setKeywordDraft("");
  }

  function removeKeyword(keyword: string) {
    setKeywords((prev) => prev.filter((k) => k !== keyword));
  }

  function handleSave() {
    const config: GuardrailConfig = {
      // Action-based blocks are always sent so the chosen action persists across
      // saves (the backend treats "disabled" as off). Send a PII `types` subset
      // only when the user narrowed it; an empty/all selection omits it so the
      // backend defaults to all detectors.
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
        toast.error("Max input tokens must be a positive whole number.");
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
        // Only send a candidate list when the user narrowed it; an empty list
        // means "use all configured models" — the backend's catalog default.
        if (candidates.length > 0) {
          config.max_cost_per_request.candidates = candidates as [
            string,
            ...string[],
          ];
        }
      }
    }

    startTransition(async () => {
      const result = await saveGuardrails({ enabled: masterEnabled, config });
      if (result.ok) toast.success("Guardrails saved.");
      else toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Master toggle */}
      <Card>
        <CardContent className="flex items-center justify-between gap-4 py-1">
          <div>
            <p className="text-sm font-semibold text-foreground">Enable guardrails</p>
            <p className="text-sm text-muted-foreground">
              Master switch. When off, the gateway skips the guardrail engine
              entirely and no checks run — regardless of the settings below.
            </p>
          </div>
          <Switch
            checked={masterEnabled}
            onCheckedChange={setMasterEnabled}
            aria-label="Enable guardrails"
          />
        </CardContent>
      </Card>

      <div className={cn("flex flex-col gap-6", !masterEnabled && "opacity-60")}>
        {/* ── Safety ── */}
        <SectionLabel>Safety — run before routing</SectionLabel>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>PII detection</CardTitle>
                <CardDescription>
                  Detect emails, phone numbers, SSNs, credit cards, and IP
                  addresses in requests (and responses). Mask redacts matches;
                  block rejects the request.
                </CardDescription>
              </div>
              <ActionSelect
                value={piiAction}
                onChange={(v) => setPiiAction(v as PiiAction)}
                options={[
                  { value: "disabled", label: "Disabled" },
                  { value: "detect", label: "Detect only" },
                  { value: "mask", label: "Mask" },
                  { value: "block", label: "Block" },
                ]}
              />
            </div>
          </CardHeader>
          {piiAction !== "disabled" && (
            <CardContent>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Types to detect
              </p>
              <div className="flex flex-wrap gap-4">
                {PII_TYPES.map((type) => (
                  <label
                    key={type}
                    className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
                  >
                    <Checkbox
                      checked={piiTypes.includes(type)}
                      onCheckedChange={(c) => togglePiiType(type, c === true)}
                    />
                    {PII_TYPE_LABELS[type]}
                  </label>
                ))}
              </div>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Prompt injection protection</CardTitle>
                <CardDescription>
                  Detect jailbreak / instruction-override attempts (e.g. “ignore
                  previous instructions”, “reveal the system prompt”).
                </CardDescription>
              </div>
              <ActionSelect
                value={injectionAction}
                onChange={(v) => setInjectionAction(v as WarnAction)}
                options={WARN_OPTIONS}
              />
            </div>
          </CardHeader>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Keyword blocking</CardTitle>
                <CardDescription>
                  Warn on or block requests containing your organization&apos;s
                  blocked keywords (case-insensitive).
                </CardDescription>
              </div>
              <ActionSelect
                value={keywordAction}
                onChange={(v) => setKeywordAction(v as WarnAction)}
                options={WARN_OPTIONS}
              />
            </div>
          </CardHeader>
          {keywordAction !== "disabled" && (
            <CardContent className="flex flex-col gap-2.5">
              <label
                htmlFor="guardrail-keywords"
                className="text-sm font-medium text-foreground"
              >
                Blocked keywords
              </label>
              <div className="flex gap-2">
                <Input
                  id="guardrail-keywords"
                  value={keywordDraft}
                  onChange={(e) => setKeywordDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addKeyword();
                    }
                  }}
                  placeholder="Add a keyword and press Enter"
                  className="flex-1"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addKeyword}
                  disabled={keywordDraft.trim().length === 0}
                >
                  Add
                </Button>
              </div>
              {keywords.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {keywords.map((keyword) => (
                    <Badge
                      key={keyword}
                      variant="secondary"
                      className="gap-1 pr-1 font-normal"
                    >
                      {keyword}
                      <button
                        type="button"
                        onClick={() => removeKeyword(keyword)}
                        aria-label={`Remove ${keyword}`}
                        className="rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No keywords added yet.
                </p>
              )}
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Max input tokens</CardTitle>
                <CardDescription>
                  Reject requests whose estimated input exceeds this limit, before
                  any provider call.
                </CardDescription>
              </div>
              <Switch
                checked={maxInputEnabled}
                onCheckedChange={setMaxInputEnabled}
                aria-label="Enable max input tokens"
              />
            </div>
          </CardHeader>
          {maxInputEnabled && (
            <CardContent className="flex flex-col gap-1.5">
              <label
                htmlFor="guardrail-max-input"
                className="text-sm font-medium text-foreground"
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
                className="max-w-40"
              />
            </CardContent>
          )}
        </Card>

        {/* ── Usage ── */}
        <SectionLabel>Usage — run after routing</SectionLabel>

        <Card>
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle>Max cost per request</CardTitle>
                <CardDescription>
                  Estimate the request cost using the selected model&apos;s
                  pricing and reject it if it exceeds this threshold (USD).
                </CardDescription>
              </div>
              <Switch
                checked={maxCostEnabled}
                onCheckedChange={setMaxCostEnabled}
                aria-label="Enable max cost per request"
              />
            </div>
          </CardHeader>
          {maxCostEnabled && (
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="guardrail-max-cost"
                  className="text-sm font-medium text-foreground"
                >
                  Cost limit (USD)
                </label>
                <Input
                  id="guardrail-max-cost"
                  type="number"
                  min={0}
                  step="0.01"
                  value={maxCostLimit}
                  onChange={(e) => setMaxCostLimit(e.target.value)}
                  className="max-w-40"
                />
              </div>

              {/* Cost-aware routing — only applies to model: "auto" requests. */}
              <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-muted/30 p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      Cost-aware routing
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Instead of blocking an over-limit{" "}
                      <code className="font-mono text-xs">
                        model: &quot;auto&quot;
                      </code>{" "}
                      request, automatically pick the best model that fits under
                      the limit (and can still serve the request) &mdash; ranked by
                      quality, cost, and latency. Blocks only when none qualifies.
                      Explicitly-named models are never swapped.
                    </p>
                  </div>
                  <Switch
                    checked={costAwareEnabled}
                    onCheckedChange={setCostAwareEnabled}
                    aria-label="Enable cost-aware routing"
                  />
                </div>

                {costAwareEnabled && (
                  <div className="flex flex-col gap-2">
                    <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      Candidate models
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Which models the gateway may fall back to. Leave all
                      unchecked to consider every model from your configured
                      providers (ranked by best value).
                    </p>
                    {catalog.length > 0 ? (
                      <div className="flex flex-wrap gap-x-4 gap-y-2.5 pt-1">
                        {catalog.map((m) => (
                          <label
                            key={`${m.provider}/${m.model}`}
                            className="flex cursor-pointer items-center gap-2 text-sm text-foreground"
                          >
                            <Checkbox
                              checked={candidates.includes(m.model)}
                              onCheckedChange={(c) =>
                                toggleCandidate(m.model, c === true)
                              }
                            />
                            <span className="font-mono text-xs">{m.model}</span>
                            <span className="text-xs text-muted-foreground">
                              {m.provider}
                            </span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Model catalog unavailable — the gateway will use all
                        configured models.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={isPending}>
          {isPending ? "Saving…" : "Save guardrails"}
        </Button>
      </div>
    </div>
  );
}

const WARN_OPTIONS = [
  { value: "disabled", label: "Disabled" },
  { value: "warn", label: "Warn" },
  { value: "block", label: "Block" },
];

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
      {children}
    </p>
  );
}

function ActionSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-36 shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
