"use client";

import { useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import {
  Brain,
  Check,
  ChevronDown,
  Code2,
  Coins,
  Eye,
  GitBranch,
  Loader2,
  Plus,
  Scale,
  Search,
  Sparkles,
  Star,
  Workflow,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { DASHBOARD_HEADER_ACTION_BUTTON_CLASS } from "@/components/dashboard/filter-toolbar-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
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

function connectedProvidersFromCatalog(catalog: CatalogModel[]): Provider[] {
  const connected = new Set(catalog.map((m) => m.provider));
  return PROVIDERS.filter((p) => connected.has(p));
}

const GOAL_META: Record<
  RoutingGoal,
  { icon: LucideIcon; description: string }
> = {
  balanced: {
    icon: Scale,
    description: "Balance cost, latency, and capability",
  },
  cheapest: {
    icon: Coins,
    description: "Minimize spend per request",
  },
  fastest: {
    icon: Zap,
    description: "Prioritize low-latency models",
  },
  best_quality: {
    icon: Sparkles,
    description: "Prioritize the strongest models",
  },
};

const CAPABILITY_ICONS: Record<CapabilityKey, LucideIcon> = {
  reasoning: Brain,
  coding: Code2,
  vision: Eye,
  tools: Wrench,
};

function FormSection({
  title,
  description,
  badge,
  children,
}: {
  title: string;
  description?: string;
  badge?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-semibold tracking-tight text-foreground">
            {title}
          </h3>
          {badge ? (
            <Badge
              variant="outline"
              className="h-5 border-border/60 bg-muted/30 px-1.5 text-[10px] font-medium text-muted-foreground"
            >
              {badge}
            </Badge>
          ) : null}
        </div>
        {description ? (
          <p className="text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

type PolicyKind = "feature" | "default";

const POLICY_KIND_OPTIONS: {
  kind: PolicyKind;
  icon: LucideIcon;
  title: string;
  description: string;
  example: string;
}[] = [
  {
    kind: "feature",
    icon: Workflow,
    title: "Feature policy",
    description:
      "Applies when the request sends a matching metadata.feature value.",
    example: 'feature: "chat" → this policy',
  },
  {
    kind: "default",
    icon: Star,
    title: "Default policy",
    description:
      "Catch-all when no feature is sent, or no feature policy matches.",
    example: "Unknown features → this policy",
  },
];

function PolicyTypePicker({
  value,
  onChange,
}: {
  value: PolicyKind;
  onChange: (kind: PolicyKind) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {POLICY_KIND_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const selected = value === opt.kind;
        const isDefaultOption = opt.kind === "default";

        return (
          <button
            key={opt.kind}
            type="button"
            onClick={() => onChange(opt.kind)}
            className={cn(
              "relative flex flex-col items-start gap-3 rounded-xl border p-4 text-left transition-all",
              selected
                ? "border-brand-border/70 bg-brand-subtle/40 ring-1 ring-brand-border/30"
                : "border-border/60 bg-card hover:border-border hover:bg-muted/20",
            )}
          >
            {selected ? (
              <span className="absolute top-3 right-3 flex size-5 items-center justify-center rounded-full bg-brand text-background">
                <Check className="size-3" />
              </span>
            ) : null}
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg border",
                selected
                  ? isDefaultOption
                    ? "border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400"
                    : "border-brand-border/60 bg-brand-subtle/80 text-brand-strong"
                  : "border-border/60 bg-muted/40 text-muted-foreground",
              )}
            >
              <Icon className="size-4" />
            </div>
            <div className="min-w-0 pr-6">
              <p className="text-sm font-semibold text-foreground">{opt.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {opt.description}
              </p>
              <p className="mt-2 rounded-md bg-muted/40 px-2 py-1 font-mono text-[10px] text-muted-foreground">
                {opt.example}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function PolicyTypeLocked({ kind }: { kind: PolicyKind }) {
  const opt = POLICY_KIND_OPTIONS.find((o) => o.kind === kind)!;
  const Icon = opt.icon;

  return (
    <div className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/20 px-4 py-3">
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg border",
          kind === "default"
            ? "border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400"
            : "border-brand-border/60 bg-brand-subtle/60 text-brand-strong",
        )}
      >
        <Icon className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-foreground">{opt.title}</p>
          <Badge
            variant="outline"
            className="h-5 border-border/60 bg-background px-1.5 text-[10px] text-muted-foreground"
          >
            Cannot change
          </Badge>
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{opt.description}</p>
      </div>
    </div>
  );
}

function ToggleChip({
  selected,
  onClick,
  icon: Icon,
  label,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: LucideIcon;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all",
        selected
          ? "border-brand-border/70 bg-brand-subtle/60 text-brand-strong shadow-sm"
          : "border-border/70 bg-background text-muted-foreground hover:border-border hover:bg-muted/40 hover:text-foreground",
      )}
    >
      {Icon ? <Icon className="size-3.5 shrink-0" /> : null}
      {label}
      {selected ? <Check className="size-3 shrink-0 opacity-80" /> : null}
    </button>
  );
}

function GoalPicker({
  value,
  onChange,
}: {
  value: RoutingGoal;
  onChange: (goal: RoutingGoal) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {ROUTING_GOALS.map((goal) => {
        const meta = GOAL_META[goal];
        const Icon = meta.icon;
        const selected = value === goal;
        return (
          <button
            key={goal}
            type="button"
            onClick={() => onChange(goal)}
            className={cn(
              "flex items-start gap-3 rounded-xl border p-3 text-left transition-all",
              selected
                ? "border-brand-border/70 bg-brand-subtle/40 ring-1 ring-brand-border/30"
                : "border-border/60 bg-card hover:border-border hover:bg-muted/20",
            )}
          >
            <div
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                selected
                  ? "border-brand-border/60 bg-brand-subtle/80 text-brand-strong"
                  : "border-border/60 bg-muted/40 text-muted-foreground",
              )}
            >
              <Icon className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-foreground">
                {GOAL_LABELS[goal]}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                {meta.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function ModelPicker({
  catalog,
  selected,
  onToggle,
  onRemove,
  placeholder,
  single = false,
}: {
  catalog: CatalogModel[];
  selected: string[];
  onToggle: (model: string) => void;
  onRemove?: (model: string) => void;
  placeholder: string;
  single?: boolean;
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
    <div className="flex flex-col gap-2">
      <Popover
        modal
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
              "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 text-sm transition-colors outline-none select-none hover:bg-muted/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              selected.length === 0 && "text-muted-foreground",
            )}
          >
            <span className="truncate font-mono text-xs">{label}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          className="w-(--radix-popover-trigger-width) p-0"
          align="start"
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-2 border-b border-border/60 px-3 py-2.5">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search models…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="max-h-60 overflow-y-auto overscroll-contain p-1.5">
            {PROVIDERS.map((provider) => ({
              provider,
              models: catalog.filter(
                (m) =>
                  m.provider === provider &&
                  (!search.trim() ||
                    m.model
                      .toLowerCase()
                      .includes(search.trim().toLowerCase())),
              ),
            }))
              .filter((g) => g.models.length > 0)
              .map((g) => (
                <div key={g.provider}>
                  <p className="px-2 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {PROVIDER_LABELS[g.provider]}
                  </p>
                  {g.models.map((m) => (
                    <button
                      key={`${m.provider}/${m.model}`}
                      type="button"
                      onClick={() => {
                        onToggle(m.model);
                        if (single) setOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground",
                        selected.includes(m.model) && "bg-accent/60",
                      )}
                    >
                      <span className="truncate font-mono text-xs">
                        {m.model}
                      </span>
                      {selected.includes(m.model) ? (
                        <Check className="size-3.5 shrink-0 text-foreground" />
                      ) : null}
                    </button>
                  ))}
                </div>
              ))}
            {catalog.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                No models available — connect a provider key first.
              </p>
            ) : null}
          </div>
        </PopoverContent>
      </Popover>

      {!single && selected.length > 0 && onRemove ? (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((model) => (
            <Badge
              key={model}
              variant="secondary"
              className="gap-1 rounded-md px-2 py-1 font-mono text-[11px] font-normal"
            >
              {model}
              <button
                type="button"
                onClick={() => onRemove(model)}
                className="rounded-sm text-muted-foreground transition-colors hover:text-foreground"
                aria-label={`Remove ${model}`}
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function PolicyFormDialog({
  catalog,
  policy,
  hasExistingDefault = false,
  /** On create, skip the type picker and open directly as this kind. */
  createAs,
  trigger,
  open: openProp,
  onOpenChange: onOpenChangeProp,
}: {
  catalog: CatalogModel[];
  policy?: RoutingPolicyRow;
  /** When true, the default-policy option is disabled for new policies. */
  hasExistingDefault?: boolean;
  createAs?: PolicyKind;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isEdit = !!policy;
  const isControlled = openProp !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? openProp : internalOpen;
  const [isPending, startTransition] = useTransition();

  const [isDefault, setIsDefault] = useState(
    policy?.is_default ?? createAs === "default",
  );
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
  const [pinnedEnabled, setPinnedEnabled] = useState(!!policy?.pinned_model);
  const [pinnedModel, setPinnedModel] = useState(policy?.pinned_model ?? "");
  const [enabled, setEnabled] = useState(policy?.enabled ?? true);

  function reset() {
    setIsDefault(policy?.is_default ?? createAs === "default");
    setFeature(policy?.feature ?? "");
    setGoal(policy?.goal ?? "balanced");
    setCapabilities(policy?.required_capabilities ?? []);
    setProviders(policy?.preferred_providers ?? []);
    setPreferredModels(policy?.preferred_models ?? []);
    setTokenEnabled(!!policy?.input_token);
    setTokenOperator(policy?.input_token?.operator ?? "gt");
    setTokenValue(policy?.input_token ? String(policy.input_token.value) : "");
    setTokenModel(policy?.input_token?.action.model ?? "");
    setPinnedEnabled(!!policy?.pinned_model);
    setPinnedModel(policy?.pinned_model ?? "");
    setEnabled(policy?.enabled ?? true);
  }

  function handleOpenChange(next: boolean) {
    if (isPending) return;
    if (isControlled) onOpenChangeProp?.(next);
    else setInternalOpen(next);
    if (!next) reset();
  }

  const policyKind: PolicyKind = isDefault ? "default" : "feature";
  const connectedProviders = connectedProvidersFromCatalog(catalog);
  // Only ask "what kind?" when creating and the org has no default yet — and
  // the caller didn't already pick (toolbar = feature, banner = default).
  const showTypePicker =
    isEdit || (!hasExistingDefault && createAs === undefined);

  function setPolicyKind(kind: PolicyKind) {
    setIsDefault(kind === "default");
    if (kind === "default") setFeature("");
  }

  function handleSubmit() {
    if (!isDefault && feature.trim() === "") {
      toast.error("Enter a feature name for this policy.");
      return;
    }
    if (tokenEnabled && (tokenValue.trim() === "" || !tokenModel)) {
      toast.error(
        "Set a token threshold and target model, or turn off the input-token rule.",
      );
      return;
    }
    if (pinnedEnabled && !pinnedModel) {
      toast.error("Select a model to pin, or turn off the pinned model.");
      return;
    }

    const selectedTokenModel = catalog.find((m) => m.model === tokenModel);
    const input = {
      feature: isDefault ? null : feature.trim(),
      is_default: isDefault,
      goal,
      required_capabilities: capabilities,
      preferred_providers: providers.filter((p) =>
        connectedProviders.includes(p),
      ),
      preferred_models: preferredModels,
      input_token: tokenEnabled
        ? {
            operator: tokenOperator,
            value: Number(tokenValue),
            action: {
              model: tokenModel,
              provider: selectedTokenModel?.provider,
            },
          }
        : null,
      pinned_model: pinnedEnabled ? pinnedModel : null,
      enabled,
    };

    startTransition(async () => {
      const result = isEdit
        ? await updateRoutingPolicy(policy!.id, input)
        : await createRoutingPolicy(input);
      if (result.ok) {
        toast.success(
          isEdit ? "Routing policy updated." : "Routing policy created.",
        );
        handleOpenChange(false);
      } else {
        toast.error(result.error);
      }
    });
  }

  const policyTitle = isEdit
    ? isDefault
      ? "Edit default policy"
      : `Edit "${policy?.feature}" policy`
    : isDefault
      ? "New default policy"
      : "New feature policy";

  const headerHint = isDefault
    ? "Applies to every auto request with no matching feature policy — one per organization."
    : "Applies only when metadata.feature matches the name you define below.";

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      {!isControlled ? (
        <SheetTrigger asChild>
          {trigger ?? (
            <Button variant="outline" className={DASHBOARD_HEADER_ACTION_BUTTON_CLASS}>
              <Plus className="size-3.5" />
              {createAs === "default" ? "Set default policy" : "New feature policy"}
            </Button>
          )}
        </SheetTrigger>
      ) : null}
      <SheetContent
        showCloseButton
        className="flex w-full flex-col gap-0 overflow-hidden p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        <SheetTitle className="sr-only">{policyTitle}</SheetTitle>
        <SheetDescription className="sr-only">
          Configure intelligent routing for model auto requests.
        </SheetDescription>

        {/* Header */}
        <div className="relative shrink-0 border-b border-border/60 bg-linear-to-b from-brand-subtle/30 to-transparent px-6 py-5 dark:from-brand-subtle/10">
          <div className="flex items-start gap-4 pr-8">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border/50 bg-brand-subtle/60 text-brand-strong shadow-sm">
              <GitBranch className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-heading text-lg font-semibold tracking-tight text-foreground">
                {policyTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {headerHint}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-card/80 px-4 py-3 shadow-sm backdrop-blur-sm">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                Policy status
              </p>
              <p className="text-xs text-muted-foreground">
                {enabled
                  ? "Active — the router will use this policy"
                  : "Disabled — requests skip this policy"}
              </p>
            </div>
            <Switch
              checked={enabled}
              onCheckedChange={setEnabled}
              aria-label="Enable policy"
            />
          </div>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
          <div className="flex flex-col gap-8">
            {showTypePicker ? (
              <FormSection
                title={isEdit ? "Policy type" : "What kind of policy?"}
                description={
                  isEdit
                    ? "Policy type is fixed after creation."
                    : "Choose whether this policy targets a specific feature or acts as your organization-wide fallback."
                }
                badge={isEdit ? undefined : "Step 1"}
              >
                {isEdit ? (
                  <PolicyTypeLocked kind={policyKind} />
                ) : (
                  <PolicyTypePicker
                    value={policyKind}
                    onChange={setPolicyKind}
                  />
                )}
              </FormSection>
            ) : null}

            {!isDefault ? (
              <FormSection
                title="Feature name"
                description="Must exactly match the metadata.feature value your application sends."
                badge={!isEdit && showTypePicker ? "Step 2" : undefined}
              >
                <div className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
                  <label
                    htmlFor="policy-feature"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Feature identifier
                  </label>
                  <Input
                    id="policy-feature"
                    value={feature}
                    onChange={(e) => setFeature(e.target.value)}
                    placeholder="e.g. chat, summarization, codegen"
                    className="h-10 border-border/60 bg-muted/20 font-mono text-sm"
                  />
                </div>
              </FormSection>
            ) : (
              <FormSection
                title="Fallback behavior"
                description="This policy has no feature name — it catches everything else."
                badge={!isEdit && showTypePicker ? "Step 2" : undefined}
              >
                <div className="rounded-xl border border-amber-200/50 bg-amber-50/50 px-4 py-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                  <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200/90">
                    Used when a request has no{" "}
                    <code className="font-mono">metadata.feature</code>, sends an
                    unknown feature, or no feature policy matches. Only one
                    default policy is allowed per organization.
                  </p>
                </div>
              </FormSection>
            )}

            <FormSection
              title="Pinned model"
              description="Always route this policy to one model, skipping every setting below."
              badge="Advanced"
            >
              <div
                className={cn(
                  "overflow-hidden rounded-xl border shadow-sm transition-colors",
                  pinnedEnabled
                    ? "border-brand-border/50 bg-brand-subtle/10"
                    : "border-border/60 bg-card",
                )}
              >
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Force a specific model
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Overrides capabilities, preferences, the input-size
                      override, and the goal
                    </p>
                  </div>
                  <Switch
                    checked={pinnedEnabled}
                    onCheckedChange={setPinnedEnabled}
                    aria-label="Enable pinned model"
                  />
                </div>

                {pinnedEnabled ? (
                  <div className="flex flex-col gap-1.5 border-t border-border/50 bg-muted/10 px-4 py-4">
                    <p className="text-xs font-medium text-muted-foreground">
                      Always route to
                    </p>
                    <ModelPicker
                      catalog={catalog}
                      selected={pinnedModel ? [pinnedModel] : []}
                      onToggle={(m) =>
                        setPinnedModel((cur) => (cur === m ? "" : m))
                      }
                      placeholder="Select model to pin"
                      single
                    />
                  </div>
                ) : null}
              </div>
            </FormSection>

            <FormSection
              title="Routing goal"
              description="How eligible models are ranked after capabilities and preferences are applied."
            >
              <GoalPicker value={goal} onChange={setGoal} />
            </FormSection>

            <FormSection
              title="Model constraints"
              description="Narrow the candidate pool. Every selected capability must be supported."
              badge="Optional"
            >
              <div className="flex flex-col gap-4 rounded-xl border border-border/60 bg-card p-4 shadow-sm">
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Required capabilities
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {CAPABILITY_KEYS.map((cap) => (
                      <ToggleChip
                        key={cap}
                        selected={capabilities.includes(cap)}
                        onClick={() =>
                          setCapabilities((c) => toggle(c, cap))
                        }
                        icon={CAPABILITY_ICONS[cap]}
                        label={CAPABILITY_LABELS[cap]}
                      />
                    ))}
                  </div>
                </div>

                <div className="h-px bg-border/50" />

                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Preferred providers
                  </p>
                  {connectedProviders.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {connectedProviders.map((p) => (
                        <ToggleChip
                          key={p}
                          selected={providers.includes(p)}
                          onClick={() => setProviders((c) => toggle(c, p))}
                          label={PROVIDER_LABELS[p]}
                        />
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      No providers connected — add a provider key first.
                    </p>
                  )}
                  <p className="text-[11px] text-muted-foreground">
                    Soft preference when at least one preferred provider is
                    available.
                  </p>
                </div>

                <div className="h-px bg-border/50" />

                <div className="flex flex-col gap-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Preferred models
                  </p>
                  <ModelPicker
                    catalog={catalog}
                    selected={preferredModels}
                    onToggle={(m) => setPreferredModels((c) => toggle(c, m))}
                    onRemove={(m) =>
                      setPreferredModels((c) => c.filter((x) => x !== m))
                    }
                    placeholder="Any eligible model"
                  />
                </div>
              </div>
            </FormSection>

            <FormSection
              title="Input-size override"
              description="Pin a specific model when estimated prompt size crosses a threshold."
              badge="Advanced"
            >
              <div
                className={cn(
                  "overflow-hidden rounded-xl border shadow-sm transition-colors",
                  tokenEnabled
                    ? "border-brand-border/50 bg-brand-subtle/10"
                    : "border-border/60 bg-card",
                )}
              >
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">
                      Route large inputs to a specific model
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Overrides the routing goal when the rule matches
                    </p>
                  </div>
                  <Switch
                    checked={tokenEnabled}
                    onCheckedChange={setTokenEnabled}
                    aria-label="Enable input token rule"
                  />
                </div>

                {tokenEnabled ? (
                  <div className="flex flex-col gap-3 border-t border-border/50 bg-muted/10 px-4 py-4">
                    <div className="grid gap-2 sm:grid-cols-[auto_5rem_1fr] sm:items-center">
                      <span className="text-xs font-medium text-muted-foreground">
                        When input tokens
                      </span>
                      <Select
                        value={tokenOperator}
                        onValueChange={(v) =>
                          setTokenOperator(v as PolicyOperator)
                        }
                      >
                        <SelectTrigger className="h-9 w-full border-border/60 bg-background">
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
                        className="h-9 border-border/60 bg-background font-mono text-sm"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <p className="text-xs font-medium text-muted-foreground">
                        Then route to
                      </p>
                      <ModelPicker
                        catalog={catalog}
                        selected={tokenModel ? [tokenModel] : []}
                        onToggle={(m) =>
                          setTokenModel((cur) => (cur === m ? "" : m))
                        }
                        placeholder="Select target model"
                        single
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </FormSection>
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-border/60 bg-muted/30 px-6 py-4">
          <p className="hidden text-[11px] text-muted-foreground sm:block">
            Changes apply immediately to new requests.
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={isPending}
              className="min-w-30 gap-2"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {isEdit ? "Saving…" : "Creating…"}
                </>
              ) : isEdit ? (
                "Save policy"
              ) : (
                "Create policy"
              )}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
