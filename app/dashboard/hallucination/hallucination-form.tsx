"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { CheckCircle2, Percent, ScanSearch } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  MAX_SAMPLE_RATE,
  MIN_SAMPLE_RATE,
  SAMPLE_RATE_PRESETS,
  type HallucinationSettings,
} from "@/lib/validations/hallucination";
import { saveHallucination } from "./actions";

export type HallucinationSaveActions = {
  hasChanges: boolean;
  isPending: boolean;
  onSave: () => void;
  onReset: () => void;
};

export function HallucinationForm({
  initialSettings,
  hideStickyFooter = false,
  onSaveActionsChange,
}: {
  initialSettings: HallucinationSettings;
  hideStickyFooter?: boolean;
  onSaveActionsChange?: (actions: HallucinationSaveActions | null) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [hasChanges, setHasChanges] = useState(false);

  const [enabled, _setEnabled] = useState(initialSettings.enabled);
  const [rateText, _setRateText] = useState(String(initialSettings.sampleRate));

  const parsedRate = Number(rateText);
  const rateValid =
    rateText.trim() !== "" &&
    Number.isInteger(parsedRate) &&
    parsedRate >= MIN_SAMPLE_RATE &&
    parsedRate <= MAX_SAMPLE_RATE;

  const setEnabled = (v: boolean) => {
    _setEnabled(v);
    setHasChanges(true);
  };
  const setRateText = (v: string) => {
    _setRateText(v);
    setHasChanges(true);
  };

  const handleReset = useCallback(() => {
    _setEnabled(initialSettings.enabled);
    _setRateText(String(initialSettings.sampleRate));
    setHasChanges(false);
  }, [initialSettings]);

  function handleSave() {
    if (!rateValid) return;
    startTransition(async () => {
      const result = await saveHallucination({ enabled, sampleRate: parsedRate });
      if (result.ok) {
        toast.success("Hallucination detection settings saved.");
        setHasChanges(false);
      } else {
        toast.error(result.error);
      }
    });
  }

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

  const displayRate = rateValid ? parsedRate : initialSettings.sampleRate;

  return (
    <div className="flex flex-col gap-6">
      <Card className="rounded-lg gap-0 py-0 shadow-sm">
        <CardContent className="flex items-center justify-between gap-6 px-5 py-4">
          <div className="flex items-center gap-4">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border/60 bg-muted/40">
              <ScanSearch className="size-5 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Hallucination detection
              </p>
              <p className="text-xs text-muted-foreground">
                {enabled
                  ? `Active — evaluating ${displayRate}% of successful responses`
                  : "Disabled — no responses are evaluated"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Badge
              variant="outline"
              className={cn(
                "gap-1.5 px-2.5 py-1 text-xs font-medium",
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
              aria-label="Enable hallucination detection"
            />
          </div>
        </CardContent>
      </Card>

      <div
        className={cn(
          "transition-opacity duration-300",
          !enabled && "pointer-events-none opacity-50",
        )}
      >
        <Card className="rounded-lg gap-0 py-0 shadow-sm">
          <CardHeader className="gap-3 px-5 pt-5 pb-0">
            <div className="flex size-9 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
              <Percent className="size-[18px]" />
            </div>
            <div className="space-y-1">
              <CardTitle className="text-sm font-semibold">Sampling rate</CardTitle>
              <CardDescription className="text-xs leading-relaxed">
                Percentage of successful responses evaluated by the LLM-as-a-Judge.
                Enter any whole number from {MIN_SAMPLE_RATE} to {MAX_SAMPLE_RATE},
                or pick a preset.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 px-5 pt-4 pb-5">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="hallucination-sample-rate"
                className="text-xs font-medium text-muted-foreground"
              >
                Sample rate
              </label>
              <div className="relative w-full sm:w-40">
                <Input
                  id="hallucination-sample-rate"
                  type="number"
                  inputMode="numeric"
                  min={MIN_SAMPLE_RATE}
                  max={MAX_SAMPLE_RATE}
                  step={1}
                  value={rateText}
                  onChange={(e) => setRateText(e.target.value)}
                  aria-invalid={!rateValid}
                  className={cn(
                    "h-10 border-border/60 bg-muted/30 pr-8 font-mono text-sm",
                    !rateValid && "border-destructive focus-visible:ring-destructive/30",
                  )}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
                  %
                </span>
              </div>
              {!rateValid ? (
                <p className="text-xs text-destructive">
                  Enter a whole number between {MIN_SAMPLE_RATE} and {MAX_SAMPLE_RATE}.
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {SAMPLE_RATE_PRESETS.map((preset) => {
                const active = rateValid && parsedRate === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRateText(String(preset))}
                    className={cn(
                      "inline-flex h-8 items-center rounded-lg border px-3 text-xs font-medium transition-colors duration-200",
                      active
                        ? "border-brand-border/60 bg-brand-subtle text-brand-strong"
                        : "border-border/60 bg-muted/30 text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground",
                    )}
                  >
                    {preset}%
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {!hideStickyFooter ? (
        <div
          className={cn(
            "sticky bottom-4 flex items-center justify-between gap-4 rounded-lg border bg-background/95 px-5 py-3 shadow-lg backdrop-blur-sm",
            hasChanges ? "border-brand-border/60" : "border-border/60",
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
              onClick={handleReset}
            >
              Reset
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              disabled={isPending || !hasChanges || !rateValid}
            >
              {isPending ? "Saving…" : "Save settings"}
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
