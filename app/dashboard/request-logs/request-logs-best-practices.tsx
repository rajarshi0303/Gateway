import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Filter,
  ScrollText,
  Settings,
} from "lucide-react";

const PRACTICES = [
  {
    icon: Filter,
    title: "Filter by metadata",
    description:
      "Tag requests with env and feature in metadata — then slice logs by environment or product surface without changing your API calls.",
  },
  {
    icon: ScrollText,
    title: "Inspect any row",
    description:
      "Click a request to open the detail panel: token breakdown, routing reason, retry timeline, rate-limit headers, and captured payloads.",
  },
  {
    icon: BarChart3,
    title: "Trends live in Analytics",
    description:
      "Request logs are your row-level audit trail. Head to Analytics for spend curves, failure breakdowns, and latency percentiles over time.",
  },
] as const;

export function RequestLogsBestPractices() {
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-sm font-semibold text-foreground">
          Getting the most from logs
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Operational patterns for debugging, cost attribution, and compliance
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="grid divide-y divide-border/50 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {PRACTICES.map(({ icon: Icon, title, description }) => (
            <div key={title} className="flex flex-col gap-2 px-5 py-4">
              <div className="flex items-center gap-2">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/60 bg-muted/40 text-muted-foreground">
                  <Icon className="size-3.5" />
                </div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {description}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-border/50 bg-muted/15 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-muted-foreground">
            Need request and response bodies in the detail panel? Enable payload
            logging in organization settings.
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-medium text-foreground transition-colors hover:text-brand-strong"
            >
              Analytics
              <ArrowUpRight className="size-3" />
            </Link>
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <Settings className="size-3" />
              Settings
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
