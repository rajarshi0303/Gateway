import { KeyRound } from "lucide-react";

export function ApiKeysSetupBanner() {
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <KeyRound className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Issue your first gateway credential
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Create an <code className="font-mono text-[11px]">ag_live_</code>{" "}
              key to authenticate apps, scripts, and CI pipelines against the
              gateway.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 rounded-lg border border-dashed border-border/70 bg-muted/20 px-3 py-2">
          <span className="size-1.5 rounded-full bg-amber-500" />
          <span className="text-xs font-medium text-muted-foreground">
            No keys yet
          </span>
        </div>
      </div>
    </div>
  );
}
