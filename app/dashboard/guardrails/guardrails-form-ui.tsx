"use client";

import { useState, type ReactNode } from "react";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  FlaskConical,
  Plus,
  Power,
  Regex,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { DASHBOARD_SURFACE_CLASS } from "@/components/dashboard/surface";
import { cn } from "@/lib/utils";
import {
  CUSTOM_REGEX_ALLOWED_FLAGS,
  MAX_CUSTOM_REGEX_PATTERN_LEN,
  MAX_CUSTOM_REGEX_RULES,
  type CustomRegexAction,
  type CustomRegexRule,
} from "@/lib/validations/guardrails";

// ─── shared types ───────────────────────────────────────────────────────────

export type ActionOption = {
  value: string;
  label: string;
  icon?: LucideIcon;
  activeStyle?: string;
};

function statusBadgeClass(label: string, active: boolean): string {
  if (!active || label.toLowerCase() === "off") {
    return "border-border/60 bg-muted/30 text-muted-foreground";
  }
  const key = label.toLowerCase();
  if (key === "block") {
    return "border-red-200/70 bg-red-50 text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-400";
  }
  if (key === "mask" || key === "warn") {
    return "border-amber-200/70 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400";
  }
  return "border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400";
}

function statusDotClass(label: string, active: boolean): string {
  if (!active || label.toLowerCase() === "off") {
    return "bg-muted-foreground/50";
  }
  const key = label.toLowerCase();
  if (key === "block") return "bg-red-500";
  if (key === "mask" || key === "warn") return "bg-amber-500";
  return "bg-emerald-500";
}

// ─── master engine ──────────────────────────────────────────────────────────

export function MasterEngineCard({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <div
      className={cn(
        DASHBOARD_SURFACE_CLASS,
        "rounded-lg transition-all duration-200",
        enabled
          ? "border-brand-border/50 ring-1 ring-brand-border/15"
          : "border-border/50",
      )}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <div
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200",
              enabled
                ? "border-brand-border/50 bg-brand-subtle/45 text-brand-strong dark:text-brand"
                : "border-border/60 bg-muted/40 text-muted-foreground",
            )}
          >
            <Power className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                Guardrail engine
              </p>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide",
                  statusBadgeClass(enabled ? "On" : "Off", enabled),
                )}
              >
                <span
                  className={cn(
                    "size-1.5 rounded-full",
                    statusDotClass(enabled ? "On" : "Off", enabled),
                  )}
                />
                {enabled ? "Enforcing" : "Idle"}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {enabled
                ? "Policies below are screened on every request before routing"
                : "Policies are saved but not enforced until you enable the engine"}
            </p>
          </div>
        </div>
        <Switch
          checked={enabled}
          onCheckedChange={onToggle}
          aria-label="Enable guardrails"
          className="shrink-0"
        />
      </div>
    </div>
  );
}

// ─── section header ─────────────────────────────────────────────────────────

export function SectionHeader({
  icon: Icon,
  title,
  subtitle,
  badge,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  badge?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg border border-border/50 bg-muted/40 text-muted-foreground">
            <Icon className="size-3.5" />
          </div>
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          {badge ? (
            <Badge
              variant="outline"
              className="border-border/60 bg-muted/30 text-[10px] font-medium text-muted-foreground"
            >
              {badge}
            </Badge>
          ) : null}
        </div>
        <p className="mt-2 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

// ─── policy grid ────────────────────────────────────────────────────────────

export function PolicyGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** @deprecated Prefer PolicyGrid — kept for any remaining imports. */
export function PolicyStack({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <PolicyGrid className={className}>{children}</PolicyGrid>;
}

// ─── guardrail card ─────────────────────────────────────────────────────────

export function GuardrailCard({
  title,
  description,
  icon: Icon,
  isActive,
  statusLabel,
  topRight,
  control,
  children,
  className,
}: {
  title: string;
  description: string;
  isActive?: boolean;
  statusLabel?: string;
  icon: LucideIcon;
  accent?: "brand" | "amber" | "violet";
  topRight?: React.ReactNode;
  control?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  const active = isActive ?? false;
  const status = statusLabel ?? (active ? "On" : "Off");

  return (
    <div
      className={cn(
        "group/card flex h-full flex-col overflow-hidden border transition-all duration-200",
        DASHBOARD_SURFACE_CLASS,
        "rounded-lg",
        active
          ? "border-brand-border/50 shadow-sm ring-1 ring-brand-border/15"
          : "border-border/50 hover:border-border hover:shadow-md",
        className,
      )}
    >
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg border transition-all duration-200",
                active
                  ? "border-brand-border/50 bg-brand-subtle/45 text-brand-strong dark:text-brand"
                  : "border-border/60 bg-muted/30 text-muted-foreground group-hover/card:border-border group-hover/card:bg-muted/45",
              )}
            >
              <Icon className="size-[18px]" />
            </div>
            <div className="min-w-0 space-y-1 pt-0.5">
              <p className="text-sm font-semibold tracking-tight text-foreground">
                {title}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 pt-0.5">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-wide",
                statusBadgeClass(status, active),
              )}
            >
              <span
                className={cn("size-1.5 rounded-full", statusDotClass(status, active))}
              />
              {status}
            </span>
            {topRight}
          </div>
        </div>

        {control ? <div className="mt-auto">{control}</div> : null}

        {children ? (
          <div className="animate-in fade-in-0 slide-in-from-top-1 rounded-lg border border-border/45 bg-muted/20 px-3.5 py-3 duration-200">
            {children}
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ─── action group ───────────────────────────────────────────────────────────

const ACTION_ICONS: Record<string, LucideIcon> = {
  disabled: Power,
  detect: Eye,
  mask: EyeOff,
  warn: TriangleAlert,
  block: Ban,
};

export function ActionGroup({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: ActionOption[];
}) {
  return (
    <div
      role="group"
      className="inline-flex w-full overflow-hidden rounded-lg border border-border/60 bg-muted/20 p-0.5"
    >
      {options.map((opt) => {
        const Icon = opt.icon ?? ACTION_ICONS[opt.value];
        const isSelected = value === opt.value;
        const hasCustomActive = !!opt.activeStyle;

        return (
          <button
            key={opt.value}
            type="button"
            data-action-btn
            onClick={() => onChange(opt.value)}
            aria-pressed={isSelected}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-2 text-xs font-medium whitespace-nowrap transition-all duration-150",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
              isSelected
                ? hasCustomActive
                  ? cn(opt.activeStyle, "shadow-sm")
                  : "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:bg-background/90 hover:text-foreground",
            )}
          >
            {Icon ? <Icon className="size-3.5 shrink-0 opacity-80" /> : null}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── chip toggles ───────────────────────────────────────────────────────────

export function FieldLabel({
  children,
  htmlFor,
  hint,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-muted-foreground"
      >
        {children}
      </label>
      {hint ? (
        <span className="text-[11px] text-muted-foreground">{hint}</span>
      ) : null}
    </div>
  );
}

export function ChipToggle({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={cn(
        "group/chip flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-all duration-150",
        checked
          ? "border-brand-border/50 bg-brand-subtle/45 text-foreground shadow-sm"
          : "border-border/50 bg-muted/15 text-muted-foreground hover:border-border hover:bg-muted/35 hover:text-foreground",
      )}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={(c) => onCheckedChange(c === true)}
        className="size-3.5"
      />
      {label}
    </label>
  );
}

// ─── threshold slider ─────────────────────────────────────────────────────────

export function ThresholdSlider({
  id,
  value,
  onChange,
  hint,
}: {
  id: string;
  value: number;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <FieldLabel htmlFor={id}>Sensitivity threshold</FieldLabel>
        <span className="rounded-md border border-border/50 bg-muted/40 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
          {value.toFixed(2)}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-brand transition-opacity hover:opacity-90"
        aria-label="Content moderation sensitivity threshold"
      />
      {hint ? (
        <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

// ─── keyword tags ───────────────────────────────────────────────────────────

export function KeywordInput({
  id,
  draft,
  onDraftChange,
  onAdd,
  keywords,
  onRemove,
}: {
  id: string;
  draft: string;
  onDraftChange: (v: string) => void;
  onAdd: () => void;
  keywords: string[];
  onRemove: (keyword: string) => void;
}) {
  return (
    <div className="space-y-3">
      <FieldLabel htmlFor={id} hint={keywords.length > 0 ? `${keywords.length} added` : undefined}>
        Blocked keywords
      </FieldLabel>
      <div className="flex gap-2">
        <Input
          id={id}
          value={draft}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd();
            }
          }}
          placeholder="Type a keyword, press Enter…"
          className="h-9 flex-1 border-border/60 bg-muted/30 text-sm"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onAdd}
          disabled={draft.trim().length === 0}
          className="h-9 shrink-0 px-4 text-xs"
        >
          Add
        </Button>
      </div>
      {keywords.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {keywords.map((keyword) => (
            <span
              key={keyword}
              className="group/tag inline-flex items-center gap-1.5 rounded-lg border border-border/50 bg-muted/30 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-border hover:bg-muted/50"
            >
              {keyword}
              <button
                type="button"
                onClick={() => onRemove(keyword)}
                aria-label={`Remove ${keyword}`}
                className="rounded-sm text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="size-3.5 transition-transform group-hover/tag:scale-110" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-border/50 px-3 py-2.5 text-xs text-muted-foreground">
          No keywords configured — add terms to block or warn on.
        </p>
      )}
    </div>
  );
}

// ─── custom regex ───────────────────────────────────────────────────────────

const REGEX_FLAG_OPTIONS = ["g", "i", "m", "s", "u"] as const;

const REGEX_TEMPLATES = [
  {
    label: "Employee ID",
    pattern: String.raw`EMP-\d{6}`,
    sample: "Contact EMP-104829 for access",
    action: "mask" as const,
  },
  {
    label: "UUID",
    pattern:
      "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",
    sample: "trace-id: 3fa85f64-5717-4562-b3fc-2c963f66afa6",
    action: "detect" as const,
  },
  {
    label: "API key",
    pattern: String.raw`sk-[a-zA-Z0-9]{20,}`,
    sample: "key=sk-proj-abc123xyz789secretkey",
    action: "block" as const,
  },
  {
    label: "Internal email",
    pattern: String.raw`@[a-z0-9.-]+\.internal\b`,
    sample: "reach ops@team.internal for help",
    action: "mask" as const,
  },
] as const;

export function regexError(pattern: string, flags?: string): string | null {
  if (!pattern) return null;
  if (flags && !CUSTOM_REGEX_ALLOWED_FLAGS.test(flags)) {
    return "Flags must only contain g, i, m, s, or u";
  }
  try {
    new RegExp(pattern, flags);
    return null;
  } catch (err) {
    return err instanceof Error ? err.message : "Invalid pattern";
  }
}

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

function maskPlaceholder(label: string): string {
  const slug = label
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `[REDACTED_${slug || "CUSTOM"}]`;
}

function truncatePattern(pattern: string, max = 42): string {
  if (pattern.length <= max) return pattern;
  return `${pattern.slice(0, max)}…`;
}

function ruleNeedsAttention(rule: CustomRegexRule): boolean {
  return !rule.label.trim() || !rule.pattern.trim() || !!regexError(rule.pattern, rule.flags);
}

function ActionBadge({ action }: { action: CustomRegexAction }) {
  const styles: Record<CustomRegexAction, string> = {
    detect:
      "border-border/60 bg-muted/50 text-muted-foreground",
    mask: "border-amber-200/60 bg-amber-50 text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400",
    block:
      "border-red-200/60 bg-red-50 text-red-700 dark:border-red-800/40 dark:bg-red-950/30 dark:text-red-400",
  };
  const icons: Record<CustomRegexAction, LucideIcon> = {
    detect: Eye,
    mask: EyeOff,
    block: Ban,
  };
  const Icon = icons[action];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold capitalize",
        styles[action],
      )}
    >
      <Icon className="size-3" />
      {action}
    </span>
  );
}

/** Full-width custom regex panel — replaces the nested guardrail card. */
export function CustomRegexSection({
  rules,
  isActive,
  onAdd,
  onUpdate,
  onRemove,
  onDuplicate,
  actionOptions,
}: {
  rules: CustomRegexRule[];
  isActive: boolean;
  onAdd: (seed?: Partial<CustomRegexRule>) => void;
  onUpdate: (id: string, patch: Partial<CustomRegexRule>) => void;
  onRemove: (id: string) => void;
  onDuplicate: (id: string) => void;
  actionOptions: ActionOption[];
}) {
  const atLimit = rules.length >= MAX_CUSTOM_REGEX_RULES;
  const enabledCount = rules.filter((r) => r.enabled).length;
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);

  function handleAdd(seed?: Partial<CustomRegexRule>) {
    if (atLimit) return;
    const id = crypto.randomUUID();
    setLastAddedId(id);
    onAdd({ id, ...seed });
    setExpandedIds((prev) => new Set(prev).add(id));
  }

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function isExpanded(rule: CustomRegexRule): boolean {
    if (expandedIds.has(rule.id)) return true;
    if (rule.id === lastAddedId) return true;
    if (ruleNeedsAttention(rule)) return true;
    return false;
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 border-b border-border/40 pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex size-6 items-center justify-center rounded-md bg-muted/50 text-muted-foreground">
              <Regex className="size-3.5" />
            </div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Custom patterns
            </h2>
            {isActive ? (
              <Badge
                variant="outline"
                className="border-emerald-200/60 bg-emerald-50 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
              >
                {enabledCount} active
              </Badge>
            ) : null}
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-foreground/80">
            Org-specific regex for employee IDs, API keys, project codes, and more.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {rules.length > 0 ? (
            <span className="rounded-md border border-border/50 bg-muted/30 px-2 py-1 text-[11px] font-medium tabular-nums text-muted-foreground">
              {rules.length}/{MAX_CUSTOM_REGEX_RULES}
            </span>
          ) : null}
          <Button
            type="button"
            size="sm"
            onClick={() => handleAdd()}
            disabled={atLimit}
            className="h-8 gap-1.5 text-xs"
          >
            <Plus className="size-3.5" />
            Add rule
          </Button>
        </div>
      </div>

      {!atLimit ? (
        <div className="flex flex-wrap gap-1.5">
          {REGEX_TEMPLATES.map((tpl) => (
            <button
              key={tpl.label}
              type="button"
              onClick={() =>
                handleAdd({
                  label: tpl.label,
                  pattern: tpl.pattern,
                  action: tpl.action,
                  enabled: true,
                })
              }
              className="group/tpl inline-flex items-center gap-1.5 rounded-md border border-dashed border-border/60 bg-muted/10 px-2.5 py-1.5 text-xs transition-all hover:border-brand-border/50 hover:bg-brand-subtle/30"
            >
              <Plus className="size-3 shrink-0 text-muted-foreground transition-colors group-hover/tpl:text-brand-strong" />
              <span className="font-medium text-foreground">{tpl.label}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div
        className={cn(
          DASHBOARD_SURFACE_CLASS,
          "overflow-hidden rounded-lg border-border/50",
        )}
      >
        {rules.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="mb-3 flex size-11 items-center justify-center rounded-lg border border-border/50 bg-muted/30 text-muted-foreground">
              <Regex className="size-4" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              No custom rules yet
            </p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              Start from a template above or create a blank rule with its own
              label, pattern, flags, and action.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {rules.map((rule, index) => (
              <CustomRegexRuleRow
                key={rule.id}
                rule={rule}
                index={index}
                expanded={isExpanded(rule)}
                atLimit={atLimit}
                onToggleExpand={() => toggleExpanded(rule.id)}
                onUpdate={(patch) => onUpdate(rule.id, patch)}
                onRemove={() => onRemove(rule.id)}
                onDuplicate={() => onDuplicate(rule.id)}
                actionOptions={actionOptions}
              />
            ))}
          </div>
        )}
      </div>

      {atLimit ? (
        <p className="text-center text-[11px] text-muted-foreground">
          Maximum of {MAX_CUSTOM_REGEX_RULES} rules reached.
        </p>
      ) : null}
    </section>
  );
}

function CustomRegexRuleRow({
  rule,
  index,
  expanded,
  atLimit,
  onToggleExpand,
  onUpdate,
  onRemove,
  onDuplicate,
  actionOptions,
}: {
  rule: CustomRegexRule;
  index: number;
  expanded: boolean;
  atLimit: boolean;
  onToggleExpand: () => void;
  onUpdate: (patch: Partial<CustomRegexRule>) => void;
  onRemove: () => void;
  onDuplicate: () => void;
  actionOptions: ActionOption[];
}) {
  const [sample, setSample] = useState("");
  const [testerOpen, setTesterOpen] = useState(false);
  const error = regexError(rule.pattern, rule.flags);
  const matchCount = error ? null : regexMatchCount(rule.pattern, rule.flags, sample);
  const hasAttention = ruleNeedsAttention(rule);

  return (
    <div
      className={cn(
        "transition-colors duration-200",
        rule.enabled ? "bg-background" : "bg-muted/10",
        hasAttention && !expanded && "bg-amber-50/40 dark:bg-amber-950/15",
      )}
      style={{ animationDelay: `${index * 30}ms` }}
    >
      {/* Collapsed summary row */}
      <div className="group/summary flex items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-4">
        <Switch
          checked={rule.enabled}
          onCheckedChange={(v) => onUpdate({ enabled: v })}
          aria-label={`Enable rule ${rule.label || "(unnamed)"}`}
          className="shrink-0"
        />

        <button
          type="button"
          onClick={onToggleExpand}
          className="flex min-w-0 flex-1 rounded-lg py-1 text-left transition-colors hover:bg-muted/30"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "text-sm font-medium",
                  rule.label ? "text-foreground" : "text-muted-foreground italic",
                )}
              >
                {rule.label || "Untitled rule"}
              </span>
              <ActionBadge action={rule.action} />
              {hasAttention ? (
                <span className="rounded-full bg-amber-50 px-1.5 py-px text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                  Needs attention
                </span>
              ) : null}
            </div>
            {rule.pattern && !expanded ? (
              <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                /{truncatePattern(rule.pattern, 56)}/
                {rule.flags ? rule.flags : ""}
              </p>
            ) : null}
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onToggleExpand}
                aria-expanded={expanded}
                aria-label={expanded ? "Collapse rule" : "Expand rule"}
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
              >
                <ChevronDown
                  className={cn(
                    "size-3.5 transition-transform duration-200",
                    expanded && "rotate-180",
                  )}
                />
              </button>
            </TooltipTrigger>
            <TooltipContent>{expanded ? "Collapse" : "Expand"}</TooltipContent>
          </Tooltip>
          <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover/summary:opacity-100 sm:focus-within:opacity-100">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onDuplicate}
                disabled={atLimit}
                aria-label="Duplicate rule"
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
              >
                <Copy className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>
              {atLimit ? "Rule limit reached" : "Duplicate"}
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onRemove}
                aria-label="Remove rule"
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="size-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Remove</TooltipContent>
          </Tooltip>
          </div>
        </div>
      </div>

      {/* Expanded editor */}
      {expanded ? (
        <div className="space-y-4 border-t border-border/40 bg-muted/10 px-4 py-4 animate-in fade-in-0 slide-in-from-top-1 duration-200 sm:px-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <FieldLabel htmlFor={`regex-label-${rule.id}`}>Label</FieldLabel>
              <Input
                id={`regex-label-${rule.id}`}
                value={rule.label}
                onChange={(e) => onUpdate({ label: e.target.value })}
                placeholder="e.g. Employee ID"
                maxLength={64}
                className="h-9 border-border/60 bg-background text-sm"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <FieldLabel htmlFor={`regex-pattern-${rule.id}`}>
                Pattern
              </FieldLabel>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground">
                  /
                </span>
                <Input
                  id={`regex-pattern-${rule.id}`}
                  value={rule.pattern}
                  onChange={(e) => onUpdate({ pattern: e.target.value })}
                  placeholder={String.raw`EMP-\d{6}`}
                  maxLength={MAX_CUSTOM_REGEX_PATTERN_LEN}
                  spellCheck={false}
                  className={cn(
                    "h-10 border-border/60 bg-background pl-7 pr-10 font-mono text-sm",
                    error && "border-destructive focus-visible:ring-destructive",
                  )}
                  aria-invalid={!!error}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-sm text-muted-foreground">
                  /
                </span>
              </div>
            </div>
          </div>

          <RegexFlagToggles
            flags={rule.flags ?? ""}
            onChange={(flags) => onUpdate({ flags: flags || undefined })}
          />

          {error ? (
            <p className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              {error}
            </p>
          ) : rule.pattern ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200/50 bg-emerald-50/50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/20 dark:text-emerald-400">
              <CheckCircle2 className="size-3.5 shrink-0" />
              <span>Valid pattern</span>
              {rule.action === "mask" ? (
                <span className="font-mono text-muted-foreground">
                  masks as {maskPlaceholder(rule.label)}
                </span>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-2">
            <FieldLabel>Action</FieldLabel>
            <ActionGroup
              value={rule.action}
              onChange={(v) => onUpdate({ action: v as CustomRegexAction })}
              options={actionOptions}
            />
          </div>

          <div className="rounded-xl border border-border/50 bg-background/80">
            <button
              type="button"
              onClick={() => setTesterOpen((o) => !o)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/20"
            >
              <div className="flex items-center gap-2">
                <FlaskConical className="size-4 text-muted-foreground" />
                <span className="text-xs font-semibold text-foreground">
                  Pattern tester
                </span>
                {matchCount !== null && sample ? (
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                      matchCount > 0
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {matchCount > 0
                      ? `${matchCount} match${matchCount !== 1 ? "es" : ""}`
                      : "no match"}
                  </span>
                ) : null}
              </div>
              <ChevronDown
                className={cn(
                  "size-4 text-muted-foreground transition-transform duration-200",
                  testerOpen && "rotate-180",
                )}
              />
            </button>

            {testerOpen ? (
              <div className="space-y-3 border-t border-border/40 px-4 py-4 animate-in fade-in-0 duration-200">
                <Input
                  value={sample}
                  onChange={(e) => setSample(e.target.value)}
                  placeholder="Paste sample text to test matches…"
                  spellCheck={false}
                  className="h-9 border-border/60 bg-muted/20 text-sm"
                />
                {sample && rule.pattern && !error ? (
                  <RegexMatchPreview
                    sample={sample}
                    pattern={rule.pattern}
                    flags={rule.flags}
                    action={rule.action}
                    label={rule.label}
                  />
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Enter a valid pattern and sample text to preview matches inline.
                  </p>
                )}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function RegexFlagToggles({
  flags,
  onChange,
}: {
  flags: string;
  onChange: (flags: string) => void;
}) {
  const invalid = flags.length > 0 && !CUSTOM_REGEX_ALLOWED_FLAGS.test(flags);

  function toggleFlag(flag: (typeof REGEX_FLAG_OPTIONS)[number]) {
    const set = new Set(flags.split(""));
    if (set.has(flag)) set.delete(flag);
    else set.add(flag);
    const next = REGEX_FLAG_OPTIONS.filter((f) => set.has(f)).join("");
    onChange(next);
  }

  const flagHelp: Record<(typeof REGEX_FLAG_OPTIONS)[number], string> = {
    g: "Global — find all matches",
    i: "Ignore case",
    m: "Multiline — ^ and $ match line boundaries",
    s: "Dotall — . matches newlines",
    u: "Unicode",
  };

  return (
    <div className="space-y-2">
      <FieldLabel hint="Optional">Flags</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {REGEX_FLAG_OPTIONS.map((flag) => {
          const active = flags.includes(flag);
          return (
            <Tooltip key={flag}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => toggleFlag(flag)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-md border px-2.5 py-1 font-mono text-xs font-medium transition-all duration-200",
                    active
                      ? "border-brand-border/50 bg-brand-subtle/50 text-brand-strong shadow-sm"
                      : "border-border/50 bg-background text-muted-foreground hover:border-border hover:bg-muted/30 hover:text-foreground",
                    invalid && !active && "opacity-60",
                  )}
                >
                  {flag}
                </button>
              </TooltipTrigger>
              <TooltipContent>{flagHelp[flag]}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
      {invalid ? (
        <p className="text-[11px] text-destructive">
          Only g, i, m, s, and u are allowed.
        </p>
      ) : null}
    </div>
  );
}

function RegexMatchPreview({
  sample,
  pattern,
  flags,
  action,
  label,
}: {
  sample: string;
  pattern: string;
  flags?: string;
  action: CustomRegexAction;
  label: string;
}) {
  const segments = highlightMatches(sample, pattern, flags);
  const matchCount = regexMatchCount(pattern, flags, sample) ?? 0;

  return (
    <div className="space-y-2">
      <div className="rounded-lg border border-border/50 bg-muted/20 p-3 font-mono text-xs leading-relaxed break-all text-foreground">
        {segments}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <span className="font-semibold tabular-nums text-foreground">
          {matchCount} match{matchCount !== 1 ? "es" : ""}
        </span>
        {action === "mask" && matchCount > 0 ? (
          <>
            <span>·</span>
            <span>
              Would mask as{" "}
              <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
                {maskPlaceholder(label)}
              </code>
            </span>
          </>
        ) : null}
        {action === "block" && matchCount > 0 ? (
          <>
            <span>·</span>
            <span className="text-red-600 dark:text-red-400">Would block request</span>
          </>
        ) : null}
      </div>
    </div>
  );
}

function highlightMatches(
  sample: string,
  pattern: string,
  flags?: string,
): ReactNode {
  try {
    const f = flags ?? "";
    const globalFlags = f.includes("g") ? f : `${f}g`;
    const re = new RegExp(pattern, globalFlags);
    const parts: ReactNode[] = [];
    let lastIndex = 0;
    let key = 0;

    for (const match of sample.matchAll(re)) {
      const start = match.index ?? 0;
      if (start > lastIndex) {
        parts.push(sample.slice(lastIndex, start));
      }
      const text = match[0];
      if (text.length === 0) break;
      parts.push(
        <mark
          key={key++}
          className="rounded-sm bg-amber-200/80 px-0.5 text-amber-950 dark:bg-amber-500/30 dark:text-amber-100"
        >
          {text}
        </mark>,
      );
      lastIndex = start + text.length;
    }

    if (lastIndex < sample.length) {
      parts.push(sample.slice(lastIndex));
    }

    return parts.length > 0 ? parts : sample;
  } catch {
    return sample;
  }
}