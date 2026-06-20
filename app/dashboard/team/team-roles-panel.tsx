import Link from "next/link";
import {
  ArrowUpRight,
  KeyRound,
  ScrollText,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
} from "lucide-react";

const ADMIN_CAPABILITIES = [
  {
    icon: KeyRound,
    title: "Credentials & routing",
    description:
      "Manage provider keys, gateway API keys, intelligent routing, and guardrails.",
  },
  {
    icon: Shield,
    title: "Cost & governance",
    description:
      "Configure budgets, spend alerts, and enforcement policies for the org.",
  },
  {
    icon: UserCog,
    title: "Team & settings",
    description:
      "Invite members, change roles, and update organization settings.",
  },
] as const;

const MEMBER_CAPABILITIES = [
  {
    icon: Sparkles,
    title: "Playground access",
    description:
      "Test prompts and compare models against your configured gateway.",
  },
  {
    icon: ScrollText,
    title: "Request logs",
    description:
      "Review traffic and debug requests routed through the gateway.",
  },
] as const;

export function TeamRolesPanel() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Roles & permissions
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          What each role can access in your AI Gateway workspace
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-violet-500/5 px-5 py-4 dark:bg-violet-950/20">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-violet-200/70 bg-violet-50 text-violet-600 dark:border-violet-800/50 dark:bg-violet-950/40 dark:text-violet-400">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Admin</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Full control over gateway configuration, credentials, cost
              governance, and team management. At least one admin is required
              per organization.
            </p>
          </div>
        </div>

        <div className="grid divide-y divide-border/50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {ADMIN_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="flex flex-col gap-2 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                  <p className="text-xs font-semibold text-foreground">
                    {cap.title}
                  </p>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {cap.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="border-t border-border/50 bg-muted/20 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-muted-foreground">
              <Users className="size-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-foreground">Member</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                Read and test access without changing org configuration.
                Members can use the playground and view request logs.
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {MEMBER_CAPABILITIES.map((cap) => {
                  const Icon = cap.icon;
                  return (
                    <div
                      key={cap.title}
                      className="flex items-start gap-2 rounded-lg border border-border/50 bg-background/60 px-3 py-2"
                    >
                      <Icon className="mt-0.5 size-3 shrink-0 text-muted-foreground" />
                      <div>
                        <p className="text-[11px] font-medium text-foreground">
                          {cap.title}
                        </p>
                        <p className="text-[10px] leading-relaxed text-muted-foreground">
                          {cap.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-muted/20 px-5 py-3">
          <p className="text-[11px] text-muted-foreground">
            Need to update your own profile or password?
          </p>
          <Link
            href="/dashboard/account"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
          >
            Account settings
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
