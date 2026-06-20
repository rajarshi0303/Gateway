import Link from "next/link";
import {
  ArrowUpRight,
  Code,
  PiggyBank,
  ScrollText,
  Sparkles,
} from "lucide-react";

import { cn } from "@/lib/utils";

type QuickAction = {
  label: string;
  description: string;
  href: string;
  icon: typeof Sparkles;
  accent: "amber" | "emerald" | "violet" | "sky";
  adminOnly?: boolean;
};

const ACTIONS: QuickAction[] = [
  {
    label: "Playground",
    description: "Test models and prompts live",
    href: "/dashboard/playground",
    icon: Sparkles,
    accent: "violet",
  },
  {
    label: "Request logs",
    description: "Inspect proxied API traffic",
    href: "/dashboard/request-logs",
    icon: ScrollText,
    accent: "sky",
  },
  {
    label: "API keys",
    description: "Issue gateway credentials",
    href: "/dashboard/api-keys",
    icon: Code,
    accent: "amber",
    adminOnly: true,
  },
  {
    label: "Cost governance",
    description: "Budgets, alerts, and enforcement",
    href: "/dashboard/cost-governance",
    icon: PiggyBank,
    accent: "emerald",
    adminOnly: true,
  },
];

const ACCENT_STYLES: Record<
  QuickAction["accent"],
  { icon: string; border: string; glow: string }
> = {
  amber: {
    icon: "bg-[#F4E4D0] text-[#D4883B] border-[#E8D7C8] dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/50",
    border: "hover:border-[#D4883B]/35 dark:hover:border-primary/35",
    glow: "from-[#D4883B]/10 dark:from-primary/10",
  },
  emerald: {
    icon: "bg-[#D9E8DC] text-[#2A9D6F] border-[#C8E0D0] dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/50",
    border: "hover:border-emerald-300/60 dark:hover:border-emerald-800/50",
    glow: "from-emerald-500/10",
  },
  violet: {
    icon: "bg-[#E8D9F0] text-[#7C5FA8] border-[#DCC8E8] dark:bg-violet-950/40 dark:text-violet-400 dark:border-violet-800/50",
    border: "hover:border-violet-300/60 dark:hover:border-violet-800/50",
    glow: "from-violet-500/10",
  },
  sky: {
    icon: "bg-[#D8EAF4] text-[#3B8DA8] border-[#C4D8E8] dark:bg-sky-950/40 dark:text-sky-400 dark:border-sky-800/50",
    border: "hover:border-sky-300/60 dark:hover:border-sky-800/50",
    glow: "from-sky-500/10",
  },
};

export function QuickActions({ isAdmin }: { isAdmin: boolean }) {
  const items = ACTIONS.filter((action) => !action.adminOnly || isAdmin);
  if (items.length === 0) return null;

  return (
    <section aria-label="Quick actions" className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
          Quick actions
        </h2>
        <div className="h-px flex-1 bg-border/60" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((action) => {
          const styles = ACCENT_STYLES[action.accent];
          const Icon = action.icon;
          return (
            <Link
              key={action.href}
              href={action.href}
              className={cn(
                "group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-[#E0D4C4] bg-[#FEFDFB] p-4 transition-all duration-200",
                "hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/6 dark:border-border dark:bg-card dark:hover:shadow-black/20",
                styles.border,
              )}
            >
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 bg-linear-to-br via-transparent to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100",
                  styles.glow,
                )}
              />
              <div className="relative flex items-start justify-between gap-3">
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg border transition-transform duration-200 group-hover:scale-105",
                    styles.icon,
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground/40 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-muted-foreground" />
              </div>
              <div className="relative flex flex-col gap-0.5">
                <span className="text-sm font-semibold tracking-tight text-foreground">
                  {action.label}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {action.description}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
