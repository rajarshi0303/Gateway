import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type AccountSectionProps = {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  variant?: "default" | "danger";
  children: React.ReactNode;
};

export function AccountSection({
  id,
  icon: Icon,
  title,
  description,
  variant = "default",
  children,
}: AccountSectionProps) {
  const isDanger = variant === "danger";

  return (
    <section
      id={id}
      className={cn(
        "dashboard-surface group scroll-mt-24 overflow-hidden rounded-xl border border-border/50 transition-shadow duration-200 hover:shadow-md",
        isDanger
          ? "border-destructive/25 hover:shadow-destructive/5"
          : "border-border/60 hover:shadow-black/5 dark:hover:shadow-black/20",
      )}
    >
      <div
        className={cn(
          "h-0.5 w-full",
          isDanger
            ? "bg-linear-to-r from-destructive/60 via-destructive/30 to-transparent"
            : "bg-linear-to-r from-brand-border/80 via-brand-subtle to-transparent",
        )}
      />

      <div
        className={cn(
          "flex items-start gap-3 border-b px-6 py-5",
          isDanger
            ? "border-destructive/15 bg-destructive/5"
            : "border-border/60 bg-linear-to-r from-muted/40 to-transparent",
        )}
      >
        <div
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-xl border shadow-sm transition-colors",
            isDanger
              ? "border-destructive/25 bg-destructive/10 text-destructive"
              : "border-border/60 bg-background text-muted-foreground group-hover:border-brand-border/50 group-hover:text-brand-strong",
          )}
        >
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>

      <div className="px-6 py-5">{children}</div>
    </section>
  );
}
