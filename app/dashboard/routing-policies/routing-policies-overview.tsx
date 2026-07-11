import Link from "next/link";
import { ArrowRight, Sparkles, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PolicyFormDialog } from "./policy-form-dialog";
import type { CatalogModel } from "./types";

export function RoutingPoliciesSetupBanner({
  catalogSize,
}: {
  catalogSize: number;
}) {
  if (catalogSize > 0) return null;

  return (
    <div className="dashboard-surface overflow-hidden rounded-xl border border-border/50">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-brand-border/60 bg-brand-subtle/60 text-brand-strong">
            <Sparkles className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              Connect a provider to unlock routing targets
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Intelligent routing needs at least one connected provider key so you can
              pick preferred and pinned models from your catalog.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/provider-keys"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/70 bg-muted/30 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/50"
        >
          Provider keys
          <ArrowRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}

export function RoutingPoliciesDefaultPrompt({
  catalog,
}: {
  catalog: CatalogModel[];
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-amber-200/50 bg-amber-50/40 shadow-sm dark:border-amber-900/40 dark:bg-amber-950/20">
      <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400">
            <Star className="size-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              No default policy yet
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              You have feature policies, but unmatched{" "}
              <code className="font-mono text-[11px]">model: &quot;auto&quot;</code>{" "}
              requests still use the system fallback. Set one default — only one
              is allowed per organization.
            </p>
          </div>
        </div>
        <PolicyFormDialog
          catalog={catalog}
          hasExistingDefault={false}
          createAs="default"
          trigger={
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 border-amber-200/70 bg-background/80 hover:bg-amber-50 dark:border-amber-900/50"
            >
              <Star className="size-3.5" />
              Set default policy
            </Button>
          }
        />
      </div>
    </div>
  );
}
