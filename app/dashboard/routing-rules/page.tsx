import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Workflow } from "lucide-react";
import { backend, BackendError } from "@/lib/backend/client";
import { CreateRuleDialog, type CatalogModel } from "./create-rule-dialog";
import { RoutingRulesTable, type RoutingRuleRow } from "./routing-rules-table";

type RulesResponse = { data: RoutingRuleRow[] };
type CatalogResponse = { data: CatalogModel[] };

async function fetchRoutingData(): Promise<{
  rows: RoutingRuleRow[];
  catalog: CatalogModel[];
  error: string | null;
}> {
  try {
    // Two independent backend reads — run them concurrently.
    const [rulesRes, catalogRes] = await Promise.all([
      backend.get("/routing-rules") as Promise<RulesResponse>,
      backend.get("/routing-rules/catalog") as Promise<CatalogResponse>,
    ]);
    return {
      rows: rulesRes.data ?? [],
      catalog: catalogRes.data ?? [],
      error: null,
    };
  } catch (err) {
    const message =
      err instanceof BackendError
        ? err.message
        : err instanceof Error
          ? err.message
          : "Failed to load routing rules.";
    return { rows: [], catalog: [], error: message };
  }
}

export default async function RoutingRulesPage() {
  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const { rows, catalog, error } = await fetchRoutingData();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
      <header className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-7 shadow-sm">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/5 blur-3xl dark:bg-indigo-400/8" />
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-subtle text-brand-strong">
              <Workflow className="size-5" />
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  Routing rules
                </h1>
                {rows.length > 0 ? (
                  <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                    {rows.length} {rows.length === 1 ? "rule" : "rules"}
                  </span>
                ) : null}
              </div>
              <p className="max-w-2xl text-sm text-muted-foreground">
                Override model selection for <code>model: &quot;auto&quot;</code>{" "}
                requests. Rules run in priority order before any routing goal —
                the first match wins.
              </p>
            </div>
          </div>
          <CreateRuleDialog catalog={catalog} />
        </div>
      </header>

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <RoutingRulesTable rows={rows} catalog={catalog} />
      )}
    </main>
  );
}
