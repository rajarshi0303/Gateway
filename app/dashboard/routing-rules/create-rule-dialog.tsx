"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { RuleField, RuleOperator } from "@/lib/validations/routing-rules";
import { createRoutingRule } from "./actions";

// Mirrors the backend catalog endpoint (GET /routing-rules/catalog) shape.
export type CatalogModel = {
  provider: "openai" | "anthropic";
  model: string;
  avgLatencyMs: number;
  qualityScore: number;
  contextWindow: number;
  capabilities: {
    reasoning: boolean;
    coding: boolean;
    vision: boolean;
    tools: boolean;
  };
  costScorePer1K: number | null;
};

const NUMERIC_OPERATORS: { value: RuleOperator; label: string }[] = [
  { value: "eq", label: "=" },
  { value: "gt", label: ">" },
  { value: "gte", label: "≥" },
  { value: "lt", label: "<" },
  { value: "lte", label: "≤" },
];

const inputClass =
  "h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 focus-visible:ring-2 focus-visible:ring-ring";

export function CreateRuleDialog({ catalog }: { catalog: CatalogModel[] }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [field, setField] = useState<RuleField>("task");
  const [operator, setOperator] = useState<RuleOperator>("eq");
  const [value, setValue] = useState("");
  const [model, setModel] = useState("");
  const [priority, setPriority] = useState("100");
  const [enabled, setEnabled] = useState(true);

  function reset() {
    setField("task");
    setOperator("eq");
    setValue("");
    setModel("");
    setPriority("100");
    setEnabled(true);
  }

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    setOpen(next);
    if (!next) reset();
  }

  function handleFieldChange(next: RuleField) {
    setField(next);
    // task → equality only; prompt_tokens → numeric comparison (default ">").
    setOperator(next === "task" ? "eq" : "gt");
    setValue("");
  }

  function handleSubmit() {
    const trimmed = value.trim();
    if (!model || trimmed === "") {
      toast.error("Fill in the condition and pick a model.");
      return;
    }

    const condition =
      field === "task"
        ? { field: "task" as const, operator: "eq" as const, value: trimmed }
        : { field: "prompt_tokens" as const, operator, value: Number(trimmed) };

    const selected = catalog.find((m) => m.model === model);

    startTransition(async () => {
      const result = await createRoutingRule({
        enabled,
        priority: Number(priority),
        condition,
        action: { model, provider: selected?.provider },
      });
      if (result.ok) {
        toast.success("Routing rule created.");
        handleOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="size-4" />
          New rule
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New routing rule</DialogTitle>
          <DialogDescription>
            Applied to <code>model: &quot;auto&quot;</code> requests in priority
            order, before any routing goal. The first matching rule wins.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* IF condition */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">If</label>
            <div className="flex gap-2">
              <Select
                value={field}
                onValueChange={(v) => handleFieldChange(v as RuleField)}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="task">task</SelectItem>
                  <SelectItem value="prompt_tokens">prompt_tokens</SelectItem>
                </SelectContent>
              </Select>

              {field === "task" ? (
                <div className="flex h-9 w-14 items-center justify-center rounded-md border border-input bg-muted/40 text-sm text-muted-foreground">
                  =
                </div>
              ) : (
                <Select
                  value={operator}
                  onValueChange={(v) => setOperator(v as RuleOperator)}
                >
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {NUMERIC_OPERATORS.map((op) => (
                      <SelectItem key={op.value} value={op.value}>
                        {op.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              <input
                type={field === "prompt_tokens" ? "number" : "text"}
                inputMode={field === "prompt_tokens" ? "numeric" : "text"}
                min={field === "prompt_tokens" ? 0 : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={
                  field === "task" ? "code_generation" : "100000"
                }
                className={`${inputClass} flex-1`}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {field === "task"
                ? "Matches the caller-supplied routing.task label (e.g. code_generation)."
                : "Matches the estimated prompt token count of the request."}
            </p>
          </div>

          {/* THEN route to */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Then route to
            </label>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger>
                <SelectValue placeholder="Select a model" />
              </SelectTrigger>
              <SelectContent>
                {catalog.map((m) => (
                  <SelectItem key={`${m.provider}/${m.model}`} value={m.model}>
                    <span className="font-mono text-xs">{m.model}</span>
                    <span className="ml-2 text-muted-foreground">
                      {m.provider} · q{m.qualityScore}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Priority + enabled */}
          <div className="flex items-end gap-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Priority
              </label>
              <input
                type="number"
                min={0}
                max={10000}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className={`${inputClass} w-28`}
              />
              <p className="text-xs text-muted-foreground">Lower runs first.</p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 pb-7 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="size-4 rounded border-input accent-brand"
              />
              Enabled
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={isPending}>
            {isPending ? "Creating…" : "Create rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
