"use client";

import { useState } from "react";
import { Boxes, Building2, Gauge, Tag } from "lucide-react";

import { StatCard, type StatDelta } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  QUALITY_WINDOW_KEYS,
  QUALITY_WINDOW_LABELS,
  type QualityDimensionRow,
  type QualityScores,
  type QualityWindow,
  type QualityWindowKey,
} from "@/lib/validations/quality";

function scoreLabel(window: QualityWindow): string {
  return window.score == null ? "—" : window.score.toFixed(1);
}

function deltaProp(window: QualityWindow): StatDelta | undefined {
  if (window.delta == null) return undefined;
  const sign = window.delta > 0 ? "+" : "";
  return {
    label: `${sign}${window.delta.toFixed(1)}`,
    tone: window.delta > 0 ? "good" : window.delta < 0 ? "bad" : "neutral",
  };
}

function coverageHint(window: QualityWindow): string {
  if (window.sampleCount === 0) return "No requests in this window yet";
  if (window.insufficientData) {
    return `${window.scoredCount} of ${window.sampleCount} scored — not enough data yet`;
  }
  return `${window.scoredCount} of ${window.sampleCount} requests scored`;
}

function DrilldownTable({
  title,
  icon: Icon,
  rows,
  windowKey,
}: {
  title: string;
  icon: typeof Boxes;
  rows: QualityDimensionRow[];
  windowKey: QualityWindowKey;
}) {
  return (
    <Card className="axion-card">
      <CardHeader className="flex flex-row items-center gap-2 pb-2">
        <Icon className="size-4 text-muted-foreground" />
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">
            No data for this dimension yet.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead className="text-right">Score</TableHead>
                <TableHead className="text-right">Trend</TableHead>
                <TableHead className="text-right">Coverage</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows
                .slice()
                .sort((a, b) => (b[windowKey].score ?? -1) - (a[windowKey].score ?? -1))
                .map((row) => {
                  const w = row[windowKey];
                  const delta = deltaProp(w);
                  return (
                    <TableRow key={row.dimensionValue}>
                      <TableCell className="font-medium">{row.dimensionValue}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {scoreLabel(w)}
                      </TableCell>
                      <TableCell className="text-right">
                        {delta ? (
                          <span
                            className={
                              delta.tone === "good"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : delta.tone === "bad"
                                  ? "text-red-600 dark:text-red-400"
                                  : "text-muted-foreground"
                            }
                          >
                            {delta.label}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {w.insufficientData ? (
                          <Badge variant="outline" className="text-[10px]">
                            {w.sampleCount === 0 ? "No data" : "Low volume"}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {w.scoredCount}/{w.sampleCount}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export function QualityShell({ scores }: { scores: QualityScores }) {
  const [windowKey, setWindowKey] = useState<QualityWindowKey>("today");
  const orgWindow = scores.org[windowKey];

  return (
    <div className="flex flex-col gap-6">
      <Tabs value={windowKey} onValueChange={(v) => setWindowKey(v as QualityWindowKey)}>
        <TabsList>
          {QUALITY_WINDOW_KEYS.map((key) => (
            <TabsTrigger key={key} value={key}>
              {QUALITY_WINDOW_LABELS[key]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <StatCard
        label={`Organization AI Quality — ${QUALITY_WINDOW_LABELS[windowKey]}`}
        value={scoreLabel(orgWindow)}
        icon={Gauge}
        hint={coverageHint(orgWindow)}
        delta={deltaProp(orgWindow)}
        size="hero"
        accent="emerald"
      />

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <DrilldownTable
          title="By Model"
          icon={Boxes}
          rows={scores.byModel}
          windowKey={windowKey}
        />
        <DrilldownTable
          title="By Provider"
          icon={Building2}
          rows={scores.byProvider}
          windowKey={windowKey}
        />
        <DrilldownTable
          title="By Feature"
          icon={Tag}
          rows={scores.byFeature}
          windowKey={windowKey}
        />
      </div>
    </div>
  );
}
