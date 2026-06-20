"use client";

import type { ComponentType, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export function SettingsAccordionSection({
  icon: Icon,
  title,
  badge,
  open,
  onToggle,
  children,
  disabled = false,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  badge?: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || !sectionRef.current) return;
    const frame = requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  return (
    <div
      ref={sectionRef}
      className={cn(
        "rounded-lg border transition-colors duration-150",
        open
          ? "border-border bg-muted/30"
          : "border-border/60 bg-background hover:border-border hover:bg-muted/15",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
      >
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
          <Icon className="size-3.5 shrink-0 text-muted-foreground" />
          <span>{title}</span>
          {badge}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>

      {open ? (
        <div className="border-t border-border/50 px-3 pb-3 pt-3">{children}</div>
      ) : null}
    </div>
  );
}
