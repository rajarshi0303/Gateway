import { TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CostAnomaly } from "@/lib/validations/budget";
import {
  GovernanceDataRow,
  GovernanceDataTable,
  GovernanceStatusPill,
  GovernanceTimeCell,
  GovernanceTypeIcon,
  TableCell,
  TableHead,
  governanceTableCellClass,
  governanceTableHeadClass,
} from "./governance-table-primitives";

const ANOMALIES_LIMIT = 10;

function usd(n: number): string {
  return `$${n.toFixed(2)}`;
}

/** How severe a spike reads: >= 10x is severe (danger), otherwise a warning. */
function ratioTone(ratio: number | null): "warning" | "danger" {
  return ratio != null && ratio >= 10 ? "danger" : "warning";
}

/**
 * Detected cost-anomaly feed. Each row is a day whose spend was a configured
 * multiple above the trailing baseline — "AI spending increased Nx compared to
 * normal." Read from GET /budgets (data.recentAnomalies), which the backend fills
 * from the cost_anomalies table written by the daily anomaly sweep.
 */
export function RecentAnomalies({
  anomalies,
  embedded = false,
}: {
  anomalies: CostAnomaly[];
  embedded?: boolean;
}) {
  const visible = anomalies.slice(0, ANOMALIES_LIMIT);

  const table = (
    <GovernanceDataTable
      embedded={embedded}
      isEmpty={visible.length === 0}
      emptyMessage="No anomalies detected — unusual daily-spend spikes appear here once detection is enabled."
      head={
        <>
          <TableHead className={governanceTableHeadClass}>Type</TableHead>
          <TableHead className={governanceTableHeadClass}>Detected</TableHead>
          <TableHead className={governanceTableHeadClass}>Day spend</TableHead>
          <TableHead className={governanceTableHeadClass}>Typical / day</TableHead>
          <TableHead className={governanceTableHeadClass}>Increase</TableHead>
        </>
      }
    >
      {visible.map((a) => (
        <GovernanceDataRow key={a.anomaly_date}>
          <TableCell className={governanceTableCellClass}>
            <GovernanceTypeIcon icon={TriangleAlert} />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <GovernanceTimeCell iso={a.anomaly_date} dateOnly />
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <span className="text-sm font-semibold tabular-nums text-foreground">
              {usd(a.spend_usd)}
            </span>
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <span className="text-sm tabular-nums text-muted-foreground">
              {usd(a.baseline_avg_usd)}
            </span>
          </TableCell>
          <TableCell className={governanceTableCellClass}>
            <GovernanceStatusPill
              label={a.ratio != null ? `${a.ratio.toFixed(1)}× normal` : "—"}
              tone={ratioTone(a.ratio)}
            />
          </TableCell>
        </GovernanceDataRow>
      ))}
    </GovernanceDataTable>
  );

  if (embedded) return table;

  return (
    <Card className="overflow-hidden rounded-lg border-border/60 bg-card shadow-sm dark:bg-card">
      <CardContent className="p-0">
        <CardHeader className="flex-row items-center justify-between space-y-0 border-b border-border/60 bg-muted/20 px-4 py-3">
          <div className="flex items-center gap-2">
            <TriangleAlert className="size-4 text-muted-foreground" />
            <CardTitle className="text-sm">Detected anomalies</CardTitle>
          </div>
          {visible.length > 0 && (
            <Badge variant="outline" className="text-[10px] font-medium">
              {visible.length}
              {anomalies.length > ANOMALIES_LIMIT ? ` of ${anomalies.length}` : ""}{" "}
              {visible.length === 1 ? "anomaly" : "anomalies"}
            </Badge>
          )}
        </CardHeader>
        <div className="p-4">{table}</div>
      </CardContent>
    </Card>
  );
}
