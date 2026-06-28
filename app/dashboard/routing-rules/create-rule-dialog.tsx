"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ArrowRight, Check, ChevronDown, Plus, Search } from "lucide-react";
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
import { cn } from "@/lib/utils";
import type { RuleField, RuleOperator } from "@/lib/validations/routing-rules";
import { createRoutingRule } from "./actions";

export type CatalogModel = {
  provider: "openai" | "anthropic";
  model: string;
};

const NUMERIC_OPERATORS: { value: RuleOperator; label: string }[] = [
  { value: "eq", label: "=" },
  { value: "gt", label: ">" },
  { value: "gte", label: "≥" },
  { value: "lt", label: "<" },
  { value: "lte", label: "≤" },
];


export function CreateRuleDialog({ catalog }: { catalog: CatalogModel[] }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [field, setField] = useState<RuleField>("task");
  const [operator, setOperator] = useState<RuleOperator>("eq");
  const [value, setValue] = useState("");
  const [model, setModel] = useState("");
  const [priority, setPriority] = useState("100");
  const [enabled, setEnabled] = useState(true);
  const [modelPickerOpen, setModelPickerOpen] = useState(false);
  const [modelSearch, setModelSearch] = useState("");
  const modelSearchRef = useRef<HTMLInputElement>(null);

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
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New routing rule</DialogTitle>
          <DialogDescription>
            Applied to <code>model: &quot;auto&quot;</code> requests in priority
            order, before any routing goal. The first matching rule wins.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
            <span className="rounded-md border border-violet-200/70 bg-violet-50 px-1.5 py-0.5 font-semibold uppercase tracking-wide text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-400">
              If
            </span>
            <ArrowRight className="size-3.5 shrink-0" />
            <span className="rounded-md border border-emerald-200/70 bg-emerald-50 px-1.5 py-0.5 font-semibold uppercase tracking-wide text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400">
              Then
            </span>
            <span className="text-muted-foreground/80">
              Lower priority runs first
            </span>
          </div>

          {/* IF condition */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">If</label>
            <div className="flex gap-2">
              <Select
                value={field}
                onValueChange={(v) => handleFieldChange(v as RuleField)}
              >
                <SelectTrigger className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="task">task</SelectItem>
                  <SelectItem value="prompt_tokens">
                    Route Based on Input Tokens
                  </SelectItem>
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

              <Input
                type={field === "prompt_tokens" ? "number" : "text"}
                inputMode={field === "prompt_tokens" ? "numeric" : "text"}
                min={field === "prompt_tokens" ? 0 : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={field === "task" ? "code_generation" : "100000"}
                className="flex-1"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {field === "task"
                ? "Matches the caller-supplied routing.task label (e.g. code_generation)."
                : "Routes to your chosen model when the estimated input token count matches — does not block requests."}
            </p>
          </div>

          {/* THEN route to */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Then route to
            </label>
            <Popover
              open={modelPickerOpen}
              onOpenChange={(next) => {
                setModelPickerOpen(next);
                if (next) {
                  setTimeout(() => modelSearchRef.current?.focus(), 15);
                } else {
                  setModelSearch("");
                }
              }}
            >
              <PopoverTrigger asChild>
                <button
                  type="button"
                  aria-expanded={modelPickerOpen}
                  className={cn(
                    "flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent px-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
                    !model && "text-muted-foreground",
                  )}
                >
                  {model ? (
                    <span className="font-mono text-xs">{model}</span>
                  ) : (
                    <span>Select a model</span>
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
                    ref={modelSearchRef}
                    value={modelSearch}
                    onChange={(e) => setModelSearch(e.target.value)}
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
                          (!modelSearch.trim() ||
                            m.model
                              .toLowerCase()
                              .includes(modelSearch.trim().toLowerCase())),
                      ),
                    }))
                    .filter((g) => g.models.length > 0)
                    .map((g) => (
                      <div key={g.provider}>
                        <p className="px-2 pt-1.5 pb-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                          {g.provider}
                        </p>
                        {g.models.map((m) => (
                          <button
                            key={`${m.provider}/${m.model}`}
                            type="button"
                            onClick={() => {
                              setModel(m.model);
                              setModelPickerOpen(false);
                              setModelSearch("");
                            }}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                              model === m.model && "bg-accent/50",
                            )}
                          >
                            <span className="truncate font-mono text-xs">
                              {m.model}
                            </span>
                            {model === m.model && (
                              <Check className="size-3.5 shrink-0 text-foreground" />
                            )}
                          </button>
                        ))}
                      </div>
                    ))}
                  {catalog.length > 0 &&
                    !catalog.some((m) =>
                      m.model
                        .toLowerCase()
                        .includes(modelSearch.trim().toLowerCase()),
                    ) && (
                      <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                        No models match your search.
                      </p>
                    )}
                  {catalog.length === 0 && (
                    <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                      No models available — connect a provider key first.
                    </p>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Priority + enabled */}
          <div className="flex items-center gap-6">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Priority
              </label>
              <Input
                type="number"
                min={0}
                max={10000}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-28"
              />
              <p className="text-xs text-muted-foreground">Lower runs first.</p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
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
