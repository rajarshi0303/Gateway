"use client";

import { useEffect, useMemo, useState } from "react";
import { diffLines } from "diff";
import { GitCompare } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ColumnState } from "./compare-types";

function DiffBlock({
  baselineLabel,
  compareLabel,
  baseline,
  compare,
}: {
  baselineLabel: string;
  compareLabel: string;
  baseline: string;
  compare: string;
}) {
  const parts = useMemo(
    () => diffLines(baseline, compare),
    [baseline, compare],
  );

  const hasChanges = parts.some((p) => p.added || p.removed);

  return (
    <Card className="overflow-hidden border-border/60 py-0 shadow-sm">
      <div className="border-b border-border/60 bg-muted/15 px-3 py-2.5">
        <p className="text-xs text-muted-foreground">
          Compared to <span className="font-medium text-foreground">{baselineLabel}</span>
        </p>
        <p className="text-sm font-semibold text-foreground">{compareLabel}</p>
        {!hasChanges && (
          <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
            Identical to baseline
          </p>
        )}
      </div>
      <div className="max-h-[420px] overflow-auto p-3 font-mono text-xs leading-relaxed">
        {parts.map((part, i) => {
          if (!part.added && !part.removed) {
            return (
              <span key={i} className="whitespace-pre-wrap text-muted-foreground/80">
                {part.value}
              </span>
            );
          }
          if (part.removed) {
            return (
              <span
                key={i}
                className="block whitespace-pre-wrap bg-red-500/10 text-red-800 dark:text-red-300"
              >
                {part.value.split("\n").map((line, li) => (
                  <span
                    key={li}
                    className="block before:mr-2 before:text-red-500/70 before:content-['−']"
                  >
                    {line || " "}
                  </span>
                ))}
              </span>
            );
          }
          return (
            <span
              key={i}
              className="block whitespace-pre-wrap bg-emerald-500/10 text-emerald-900 dark:text-emerald-200"
            >
              {part.value.split("\n").map((line, li) => (
                <span
                  key={li}
                  className="block before:mr-2 before:text-emerald-600/70 before:content-['+']"
                >
                  {line || " "}
                </span>
              ))}
            </span>
          );
        })}
      </div>
    </Card>
  );
}

export function CompareDiffView({
  columns,
  className,
}: {
  columns: ColumnState[];
  className?: string;
}) {
  const withContent = columns.filter(
    (c) => c.content.trim().length > 0 && c.status !== "error",
  );

  const [baselineModel, setBaselineModel] = useState(
    () => withContent[0]?.model ?? columns[0]?.model ?? "",
  );

  useEffect(() => {
    if (withContent.length === 0) return;
    if (!withContent.some((c) => c.model === baselineModel)) {
      setBaselineModel(withContent[0]!.model);
    }
  }, [withContent, baselineModel]);

  const baseline = withContent.find((c) => c.model === baselineModel) ?? withContent[0];
  const others = withContent.filter((c) => c.model !== baseline?.model);

  if (!baseline || withContent.length < 2) {
    return (
      <Card className={cn("flex min-h-[200px] items-center justify-center border-dashed py-8", className)}>
        <div className="flex flex-col items-center gap-2 px-4 text-center text-sm text-muted-foreground">
          <GitCompare className="size-8 opacity-30" />
          <p>Run a comparison with at least two responses to use diff view.</p>
        </div>
      </Card>
    );
  }

  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/50 bg-muted/20 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-muted-foreground">Baseline</span>
          <Select value={baseline.model} onValueChange={setBaselineModel}>
            <SelectTrigger className="h-8 w-[min(100%,220px)] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {withContent.map((c) => (
                <SelectItem key={c.model} value={c.model} className="text-xs">
                  {c.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-[11px] text-muted-foreground">
          <span className="text-red-600/80 dark:text-red-400">− removed</span>
          {" · "}
          <span className="text-emerald-600/80 dark:text-emerald-400">+ added</span>
          {" vs baseline"}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {others.map((col) => (
          <DiffBlock
            key={col.model}
            baselineLabel={baseline.label}
            compareLabel={col.label}
            baseline={baseline.content}
            compare={col.content}
          />
        ))}
      </div>
    </div>
  );
}
