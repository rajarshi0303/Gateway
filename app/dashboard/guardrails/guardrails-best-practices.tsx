import Link from "next/link";
import {
  ArrowUpRight,
  Eye,
  Lock,
  ScrollText,
  ShieldCheck,
} from "lucide-react";

const PRACTICES = [
  {
    icon: Eye,
    title: "Start with detect, then tighten",
    description:
      "Run PII in detect mode first to understand exposure patterns. Move to mask or block once you know what your traffic contains.",
  },
  {
    icon: Lock,
    title: "Layer safety before cost",
    description:
      "Safety checks run before routing — a blocked injection attempt never reaches a provider. Cost caps apply only after model selection.",
  },
  {
    icon: ScrollText,
    title: "Audit without raw content",
    description:
      "Violation logs record guardrail type, action, and reason — never the matched PII or keyword text — so you stay compliant by default.",
  },
] as const;

export function GuardrailsBestPractices() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Best practices
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Roll out guardrails safely as your API traffic scales
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-emerald-500/5 px-5 py-4 dark:bg-emerald-950/20">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Enable the engine before configuring individual rules
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              The master toggle must be on for any guardrail to take effect.
              Save after each change — settings apply to the next request
              immediately.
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
            Pair guardrails with monthly budgets in cost governance for full
            spend control
          </p>
          <Link
            href="/dashboard/cost-governance"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-foreground transition-colors hover:text-brand-strong"
          >
            Cost governance
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
