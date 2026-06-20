import { KeyRound } from "lucide-react";

type ProviderKeysSetupBannerProps = {
  connectedCount: number;
  totalProviders: number;
};

export function ProviderKeysSetupBanner({
  connectedCount,
  totalProviders,
}: ProviderKeysSetupBannerProps) {
  const allConnected = connectedCount === totalProviders;
  if (allConnected) return null;

  const progress = Math.round((connectedCount / totalProviders) * 100);
  const remaining = totalProviders - connectedCount;

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <KeyRound className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Complete your provider setup
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Connect {remaining} more provider{remaining === 1 ? "" : "s"} to
              unlock full model coverage.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:min-w-[180px]">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted sm:w-28 sm:flex-none">
            <div
              className="h-full rounded-full bg-linear-to-r from-brand-strong to-brand-strong/70 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-xs font-semibold tabular-nums text-foreground">
            {connectedCount}/{totalProviders}
          </span>
        </div>
      </div>
    </div>
  );
}
