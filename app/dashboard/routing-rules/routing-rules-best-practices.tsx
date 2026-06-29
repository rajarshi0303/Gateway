import Link from "next/link";
import {
  ArrowUpRight,
  ListOrdered,
  ScrollText,
  ShieldCheck,
  Tag,
} from "lucide-react";

const PRACTICES = [
  {
    icon: ListOrdered,
    title: "Newest rule wins",
    description:
      "Rules are evaluated newest-first — the most recently created matching rule wins and the rest are skipped. Add a new rule to override an older one.",
  },
  {
    icon: Tag,
    title: "Task labels are explicit",
    description:
      "Task rules only fire when you send routing.task on the request. The gateway never infers a task for you.",
  },
  {
    icon: ScrollText,
    title: "Every decision is logged",
    description:
      "Request logs record the resolved model and routing reason so you can audit why auto-routing picked a model.",
  },
] as const;

export function RoutingRulesBestPractices() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Best practices
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Design rules that stay predictable as your traffic grows
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-emerald-500/5 px-5 py-4 dark:bg-emerald-950/20">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Create and delete — no inline edit
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              To change a rule, delete it and create a new one. This keeps
              evaluation order explicit and avoids silent drift in production.
            </p>
          </div>
        </div>

        <div className="grid divide-y divide-border/50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {PRACTICES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex flex-col gap-2 px-5 py-4">
                <div className="flex items-center gap-2">
                  <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                  <p className="text-xs font-semibold text-foreground">
                    {item.title}
                  </p>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-muted/20 px-5 py-3">
          <p className="text-[11px] text-muted-foreground">
            Inspect routing decisions in request logs after enabling auto-routing
          </p>
          <Link
            href="/dashboard/request-logs"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
          >
            Request logs
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
