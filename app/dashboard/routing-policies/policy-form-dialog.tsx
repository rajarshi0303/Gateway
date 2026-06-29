"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, ChevronDown, Plus, Search } from "lucide-react";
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
import {
  CAPABILITY_KEYS,
  CAPABILITY_LABELS,
  OPERATOR_LABELS,
  PROVIDERS,
  PROVIDER_LABELS,
  POLICY_OPERATORS,
  ROUTING_GOALS,
  GOAL_LABELS,
  type CapabilityKey,
  type PolicyOperator,
  type Provider,
  type RoutingGoal,
} from "@/lib/validations/routing-policies";
import { createRoutingPolicy, updateRoutingPolicy } from "./actions";
import type { CatalogModel, RoutingPolicyRow } from "./types";

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

// Grouped model picker. Single-select (input-token target) or multi-select
// (preferred models), driven by `selected` + `onToggle`.
function ModelPicker({
  catalog,
  selected,
  onToggle,
  placeholder,
}: {
  catalog: CatalogModel[];
  selected: string[];
  onToggle: (model: string) => void;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const label =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? selected[0]
        : `${selected.length} models selected`;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setTimeout(() => searchRef.current?.focus(), 15);
        else setSearch("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-expanded={open}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent px-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30",
            selected.length === 0 && "text-muted-foreground",
          )}
        >
          <span className="truncate font-mono text-xs">{label}</span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <Search className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search models…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="max-h-60 overflow-y-auto p-1">
          {PROVIDERS.map((provider) => ({
            provider,
            models: catalog.filter(
              (m) =>
                m.provider === provider &&
                (!search.trim() ||
                  m.model.toLowerCase().includes(search.trim().toLowerCase())),
            ),
          }))
            .filter((g) => g.models.length > 0)
            .map((g) => (
              <div key={g.provider}>
                <p className="px-2 pt-1.5 pb-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {PROVIDER_LABELS[g.provider]}
                </p>
                {g.models.map((m) => (
                  <button
                    key={`${m.provider}/${m.model}`}
                    type="button"
                    onClick={() => onToggle(m.model)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                      selected.includes(m.model) && "bg-accent/50",
                    )}
                  >
                    <span className="truncate font-mono text-xs">{m.model}</span>
                    {selected.includes(m.model) && (
                      <Check className="size-3.5 shrink-0 text-foreground" />
                    )}
                  </button>
                ))}
              </div>
            ))}
          {catalog.length === 0 && (
            <p className="px-3 py-4 text-center text-xs text-muted-foreground">
              No models available — connect a provider key first.
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function PolicyFormDialog({
  catalog,
  policy,
  trigger,
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: {
  catalog: CatalogModel[];
  policy?: RoutingPolicyRow;
  trigger?: React.ReactNode;
  // Controlled mode (used to open an edit dialog from a dropdown). When omitted
  // the dialog manages its own open state behind the trigger.
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEdit = !!policy;
  const isControlled = openProp !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? openProp : internalOpen;
  const [isPending, startTransition] = useTransition();

  const [isDefault, setIsDefault] = useState(policy?.is_default ?? false);
  const [feature, setFeature] = useState(policy?.feature ?? "");
  const [goal, setGoal] = useState<RoutingGoal>(policy?.goal ?? "balanced");
  const [capabilities, setCapabilities] = useState<CapabilityKey[]>(
    policy?.required_capabilities ?? [],
  );
  const [providers, setProviders] = useState<Provider[]>(
    policy?.preferred_providers ?? [],
  );
  const [preferredModels, setPreferredModels] = useState<string[]>(
    policy?.preferred_models ?? [],
  );
  const [tokenEnabled, setTokenEnabled] = useState(!!policy?.input_token);
  const [tokenOperator, setTokenOperator] = useState<PolicyOperator>(
    policy?.input_token?.operator ?? "gt",
  );
  const [tokenValue, setTokenValue] = useState(
    policy?.input_token ? String(policy.input_token.value) : "",
  );
  const [tokenModel, setTokenModel] = useState(
    policy?.input_token?.action.model ?? "",
  );
  const [enabled, setEnabled] = useState(policy?.enabled ?? true);

  function reset() {
    setIsDefault(policy?.is_default ?? false);
    setFeature(policy?.feature ?? "");
    setGoal(policy?.goal ?? "balanced");
    setCapabilities(policy?.required_capabilities ?? []);
    setProviders(policy?.preferred_providers ?? []);
    setPreferredModels(policy?.preferred_models ?? []);
    setTokenEnabled(!!policy?.input_token);
    setTokenOperator(policy?.input_token?.operator ?? "gt");
    setTokenValue(policy?.input_token ? String(policy.input_token.value) : "");
    setTokenModel(policy?.input_token?.action.model ?? "");
    setEnabled(policy?.enabled ?? true);
  }

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    if (isControlled) onOpenChangeProp?.(next);
    else setInternalOpen(next);
    if (!next) reset();
  }

  function handleSubmit() {
    if (!isDefault && feature.trim() === "") {
      toast.error("Enter a feature name, or mark this the default policy.");
      return;
    }
    if (tokenEnabled && (tokenValue.trim() === "" || !tokenModel)) {
      toast.error("Set a token threshold and target model, or turn off the input-token rule.");
      return;
    }

    const selectedTokenModel = catalog.find((m) => m.model === tokenModel);
    const input = {
      feature: isDefault ? null : feature.trim(),
      is_default: isDefault,
      goal,
      required_capabilities: capabilities,
      preferred_providers: providers,
      preferred_models: preferredModels,
      input_token: tokenEnabled
        ? {
            operator: tokenOperator,
            value: Number(tokenValue),
            action: { model: tokenModel, provider: selectedTokenModel?.provider },
          }
        : null,
      enabled,
    };

    startTransition(async () => {
      const result = isEdit
        ? await updateRoutingPolicy(policy!.id, input)
        : await createRoutingPolicy(input);
      if (result.ok) {
        toast.success(isEdit ? "Routing policy updated." : "Routing policy created.");
        handleOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!isControlled && (
        <DialogTrigger asChild>
          {trigger ?? (
            <Button size="sm">
              <Plus className="size-4" />
              New policy
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Edit routing policy" : "New routing policy"}
          </DialogTitle>
          <DialogDescription>
            Routing strategy for <code>model: &quot;auto&quot;</code> requests. A
            request&apos;s <code>metadata.feature</code> selects its policy; the
            default policy applies when no feature matches.
          </DialogDescription>
        </DialogHeader>

        <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto px-1">
          {/* Feature / default */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Feature</label>
            {/* The default policy is unique per org and has no feature name. */}
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={isDefault}
                disabled={isEdit && policy?.is_default}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="size-4 rounded border-input accent-brand"
              />
              Default routing policy (used when no feature matches)
            </label>
            {!isDefault && (
              <Input
                value={feature}
                onChange={(e) => setFeature(e.target.value)}
                placeholder="chat"
                className="mt-1"
              />
            )}
          </div>

          {/* Goal */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Goal</label>
            <Select value={goal} onValueChange={(v) => setGoal(v as RoutingGoal)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROUTING_GOALS.map((g) => (
                  <SelectItem key={g} value={g}>
                    {GOAL_LABELS[g]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              How candidate models are ranked once capabilities and preferences are applied.
            </p>
          </div>

          {/* Required capabilities */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Required capabilities
            </label>
            <div className="flex flex-wrap gap-2">
              {CAPABILITY_KEYS.map((cap) => (
                <label
                  key={cap}
                  className={cn(
                    "flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                    capabilities.includes(cap)
                      ? "border-brand-border/70 bg-brand-subtle/50 text-brand-strong"
                      : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={capabilities.includes(cap)}
                    onChange={() => setCapabilities((c) => toggle(c, cap))}
                    className="size-3.5 rounded border-input accent-brand"
                  />
                  {CAPABILITY_LABELS[cap]}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              A model must support every selected capability to be eligible.
            </p>
          </div>

          {/* Preferred providers */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Preferred providers
            </label>
            <div className="flex flex-wrap gap-2">
              {PROVIDERS.map((p) => (
                <label
                  key={p}
                  className={cn(
                    "flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors",
                    providers.includes(p)
                      ? "border-brand-border/70 bg-brand-subtle/50 text-brand-strong"
                      : "border-border/70 bg-muted/20 text-muted-foreground hover:bg-muted/40",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={providers.includes(p)}
                    onChange={() => setProviders((c) => toggle(c, p))}
                    className="size-3.5 rounded border-input accent-brand"
                  />
                  {PROVIDER_LABELS[p]}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Soft preference — used when at least one preferred provider is available.
            </p>
          </div>

          {/* Preferred models */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">
              Preferred models
            </label>
            <ModelPicker
              catalog={catalog}
              selected={preferredModels}
              onToggle={(m) => setPreferredModels((c) => toggle(c, m))}
              placeholder="Any model"
            />
            <p className="text-xs text-muted-foreground">
              Soft preference — narrows to these models when one is eligible.
            </p>
          </div>

          {/* Input-token rule */}
          <div className="flex flex-col gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-foreground">
              <input
                type="checkbox"
                checked={tokenEnabled}
                onChange={(e) => setTokenEnabled(e.target.checked)}
                className="size-4 rounded border-input accent-brand"
              />
              Route large inputs to a specific model
            </label>
            {tokenEnabled && (
              <>
                <div className="flex gap-2">
                  <span className="flex h-9 items-center text-xs text-muted-foreground">
                    Input tokens
                  </span>
                  <Select
                    value={tokenOperator}
                    onValueChange={(v) => setTokenOperator(v as PolicyOperator)}
                  >
                    <SelectTrigger className="w-20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {POLICY_OPERATORS.map((op) => (
                        <SelectItem key={op} value={op}>
                          {OPERATOR_LABELS[op]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={tokenValue}
                    onChange={(e) => setTokenValue(e.target.value)}
                    placeholder="50000"
                    className="flex-1"
                  />
                </div>
                <ModelPicker
                  catalog={catalog}
                  selected={tokenModel ? [tokenModel] : []}
                  onToggle={(m) => setTokenModel((cur) => (cur === m ? "" : m))}
                  placeholder="Select a target model"
                />
                <p className="text-xs text-muted-foreground">
                  Pins this model when the estimated input size matches — overrides the goal.
                </p>
              </>
            )}
          </div>

          {/* Enabled */}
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
            {isPending
              ? isEdit
                ? "Saving…"
                : "Creating…"
              : isEdit
                ? "Save policy"
                : "Create policy"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
