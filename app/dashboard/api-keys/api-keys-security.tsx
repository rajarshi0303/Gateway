import Link from "next/link";
import {
  ArrowUpRight,
  EyeOff,
  Fingerprint,
  ShieldCheck,
  Trash2,
} from "lucide-react";

const SECURITY_FEATURES = [
  {
    icon: Fingerprint,
    title: "One-time reveal",
    description:
      "The full key is shown exactly once at creation. We store only a SHA-256 hash — the secret is unrecoverable by design.",
  },
  {
    icon: EyeOff,
    title: "Prefix-only display",
    description:
      "Dashboard listings show ag_live_ plus the last four characters. The middle is never stored or displayed again.",
  },
  {
    icon: Trash2,
    title: "Instant revocation",
    description:
      "Revoking a key takes effect immediately. Any in-flight request using it will receive a 401 on the next call.",
  },
] as const;

export function ApiKeysSecurityPanel() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Security & best practices
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          How gateway credentials are protected end-to-end
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/50 bg-emerald-500/5 px-5 py-4 dark:bg-emerald-950/20">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400">
            <ShieldCheck className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Scoped to your organization
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Each key maps to a single org. Rotate keys per environment
              (production, staging, CI) and revoke any that may have been
              exposed — without affecting other credentials.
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
            Need provider credentials instead? Manage upstream LLM keys separately.
          </p>
          <Link
            href="/dashboard/provider-keys"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
          >
            Provider keys
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
