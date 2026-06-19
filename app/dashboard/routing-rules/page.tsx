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
    <main className="flex w-full flex-1 flex-col">
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
              <Workflow className="size-5 text-brand-strong" />
            </div>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-foreground">
                Routing rules
              </h1>
              <p className="text-xs text-muted-foreground">
                Route requests to models by priority · {rows.length} {rows.length === 1 ? "rule" : "rules"}
              </p>
            </div>
          </div>
          <CreateRuleDialog catalog={catalog} />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-6 sm:px-8">
        {error ? (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        ) : (
          <RoutingRulesTable rows={rows} catalog={catalog} />
        )}
      </div>
    </main>
  );
}
