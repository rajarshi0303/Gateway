import { AlertTriangle, Info, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";

type DashboardAlertVariant = "error" | "warning" | "info";

const VARIANT: Record<
  DashboardAlertVariant,
  { box: string; icon: typeof XCircle }
> = {
  error: {
    box: "border-destructive/25 bg-destructive/5 text-destructive",
    icon: XCircle,
  },
  warning: {
    box: "border-amber-500/25 bg-amber-500/8 text-amber-800 dark:text-amber-300",
    icon: AlertTriangle,
  },
  info: {
    box: "border-border/70 bg-muted/40 text-muted-foreground",
    icon: Info,
  },
};

type DashboardAlertProps = {
  children: React.ReactNode;
  variant?: DashboardAlertVariant;
  className?: string;
  /** Hide leading icon. */
  hideIcon?: boolean;
};

export function DashboardAlert({
  children,
  variant = "error",
  className,
  hideIcon = false,
}: DashboardAlertProps) {
  const { box, icon: Icon } = VARIANT[variant];

  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        box,
        className,
      )}
    >
      {!hideIcon ? (
        <Icon className="mt-0.5 size-4 shrink-0 opacity-80" aria-hidden />
      ) : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
