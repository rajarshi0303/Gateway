import { Workflow } from "lucide-react";

import { Badge } from "@/components/ui/badge";

type RoutingPoliciesToolbarProps = {
  statusLabel: string;
  actions: React.ReactNode;
};

export function RoutingPoliciesToolbar({
  statusLabel,
  actions,
}: RoutingPoliciesToolbarProps) {
  return (
    <div className="relative z-30 shrink-0 border-b border-border/50 bg-background px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-1 flex items-center gap-2 pr-1">
          <Workflow className="size-3.5 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground">
            Intelligent routing
          </span>
          <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
            {statusLabel}
          </Badge>
        </div>

        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </div>
    </div>
  );
}
