import Link from "next/link";
import { ArrowUpRight, Database, EyeOff, Lock, ShieldCheck } from "lucide-react";

const SECURITY_FEATURES = [
  {
    icon: Lock,
    title: "AES-256-GCM encryption",
    description:
      "Keys are encrypted before they touch the database and decrypted only in memory to sign upstream requests.",
  },
  {
    icon: EyeOff,
    title: "Masked at rest",
    description:
      "We store a preview — the first three and last four characters. The full key is never shown again after saving.",
  },
  {
    icon: Database,
    title: "Zero plaintext storage",
    description:
      "Raw credentials never persist unencrypted. Replace or remove keys anytime without affecting other providers.",
  },
] as const;

export function ProviderKeysSecurityPanel() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Security & compliance
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Enterprise-grade key handling built into every request path
        </p>
      </div>

      <div className="dashboard-surface overflow-hidden rounded-xl border border-border/50">
        <div className="flex items-start gap-3 border-b border-border/50 bg-emerald-500/5 px-5 py-4 dark:bg-emerald-950/20">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Your credentials stay yours
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Provider keys are scoped to your organization, never shared across
              tenants, and used solely to authenticate outbound model requests.
            </p>
          </div>
        </div>

        <div className="grid divide-y divide-border/50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {SECURITY_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="flex flex-col gap-2 px-5 py-4"
              >
                <div className="flex items-center gap-2">
                  <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                  <p className="text-xs font-semibold text-foreground">
                    {feature.title}
                  </p>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-muted/20 px-5 py-3">
          <p className="text-[11px] text-muted-foreground">
            Learn how keys flow through the gateway
          </p>
          <Link
            href="/dashboard/docs"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
          >
            View documentation
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
