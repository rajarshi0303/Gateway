"use client";

import { useCallback, useState, useTransition } from "react";
import { CheckCircle2, ScanSearch, Percent } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

export function HallucinationForm({
  initialSettings,
}: {
  initialSettings: HallucinationSettings;
}) {
  const [isPending, startTransition] = useTransition();
  const [hasChanges, setHasChanges] = useState(false);

  const [enabled, _setEnabled] = useState(initialSettings.enabled);
  // The rate is a free 1–100 integer input, so track the raw text and derive
  // validity — this lets the field be mid-edit (empty/partial) without clobbering
  // state, while Save stays disabled until the value is valid.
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

  return (
    <div className="flex flex-col gap-6">
      {/* Master toggle */}
      <Card>
        <CardContent className="flex items-center justify-between gap-4 py-1">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/40 text-muted-foreground">
              <ScanSearch className="size-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Hallucination detection
              </p>
              <p className="text-xs text-muted-foreground">
                {enabled
                  ? `Active — evaluating ${rateValid ? parsedRate : initialSettings.sampleRate}% of successful responses`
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

      {/* Sampling config — gated on the master toggle */}
      <div
        className={cn(
          "transition-opacity duration-300",
          !enabled && "pointer-events-none opacity-50",
        )}
      >
        <Card>
          <CardContent className="flex flex-col gap-4 py-1">
            <div className="flex items-center gap-2">
              <Percent className="size-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Sampling rate
                </p>
                <p className="text-xs text-muted-foreground">
                  Percentage of successful responses evaluated by the
                  LLM-as-a-Judge. Enter any whole number from {MIN_SAMPLE_RATE} to{" "}
                  {MAX_SAMPLE_RATE}, or pick a preset. Lower rates reduce
                  evaluation cost.
                </p>
              </div>
            </div>

            {/* Free numeric input */}
            <div className="flex flex-col gap-1.5">
              <div className="relative w-full sm:w-40">
                <Input
                  type="number"
                  inputMode="numeric"
                  min={MIN_SAMPLE_RATE}
                  max={MAX_SAMPLE_RATE}
                  step={1}
                  value={rateText}
                  onChange={(e) => setRateText(e.target.value)}
                  aria-label="Sampling rate percent"
                  aria-invalid={!rateValid}
                  className={cn(
                    "pr-8",
                    !rateValid && "border-destructive focus-visible:ring-destructive/30",
                  )}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-muted-foreground">
                  %
                </span>
              </div>
              {!rateValid && (
                <p className="text-xs text-destructive">
                  Enter a whole number between {MIN_SAMPLE_RATE} and {MAX_SAMPLE_RATE}.
                </p>
              )}
            </div>

            {/* Preset quick-picks */}
            <div className="flex flex-wrap items-center gap-2">
              {SAMPLE_RATE_PRESETS.map((preset) => {
                const active = rateValid && parsedRate === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRateText(String(preset))}
                    className={cn(
                      "inline-flex h-7 items-center rounded-full border px-3 text-xs font-medium transition-colors",
                      active
                        ? "border-brand-border/60 bg-brand-subtle text-brand-strong dark:text-brand"
                        : "border-border/60 bg-muted/30 text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                    )}
                  >
                    {preset}%
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-muted-foreground">
              Evaluation runs asynchronously after the response is returned — it
              never adds latency, and always uses the platform&apos;s own model
              (it never consumes your provider quota).
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Sticky save footer */}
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
            disabled={isPending || !hasChanges || !rateValid}
          >
            {isPending ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </div>
    </div>
  );
}
