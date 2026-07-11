"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { startRouteTransition } from "@/components/navigation-progress";
import { getFlatNavItems } from "@/lib/dashboard-nav";
import { cn } from "@/lib/utils";

type CommandMenuProps = {
  isAdmin: boolean;
};

function getShortcutLabel() {
  if (typeof navigator === "undefined") return "⌘K";
  return /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? "⌘K" : "Ctrl K";
}

export function CommandMenu({ isAdmin }: CommandMenuProps) {
  const router = useRouter();
  const [shortcutLabel] = useState(getShortcutLabel);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const items = useMemo(() => getFlatNavItems(isAdmin), [isAdmin]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(normalized) ||
        item.section.toLowerCase().includes(normalized) ||
        item.description?.toLowerCase().includes(normalized),
    );
  }, [items, query]);

  const safeActiveIndex =
    filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  const selectItem = useCallback(
    (href: string) => {
      setOpen(false);
      setQuery("");
      setActiveIndex(0);
      startRouteTransition();
      router.push(href);
    },
    [router],
  );

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setQuery("");
      setActiveIndex(0);
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(true)}
            className="h-7 min-w-7 gap-0 rounded-lg border-border/60 bg-muted/25 px-2 font-mono text-[11px] font-medium text-muted-foreground shadow-none transition-colors hover:bg-muted/45 hover:text-foreground"
            aria-label="Open command menu"
          >
            {shortcutLabel}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">Search pages · {shortcutLabel}</TooltipContent>
      </Tooltip>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="gap-0 overflow-hidden p-0 sm:max-w-lg"
        >
          <DialogHeader className="border-b border-border/60 px-4 py-3 text-left">
            <DialogTitle className="sr-only">Search dashboard</DialogTitle>
            <DialogDescription className="sr-only">
              Jump to any page in your workspace
            </DialogDescription>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Search pages, settings, logs…"
                className="h-10 border-0 bg-transparent pl-9 shadow-none focus-visible:ring-0"
                onKeyDown={(event) => {
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      filtered.length ? (index + 1) % filtered.length : 0,
                    );
                  }
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    setActiveIndex((index) =>
                      filtered.length
                        ? (index - 1 + filtered.length) % filtered.length
                        : 0,
                    );
                  }
                  if (event.key === "Enter" && filtered[safeActiveIndex]) {
                    event.preventDefault();
                    selectItem(filtered[safeActiveIndex].href);
                  }
                }}
              />
            </div>
          </DialogHeader>

          <div className="max-h-80 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                No pages match &ldquo;{query}&rdquo;
              </p>
            ) : (
              filtered.map((item, index) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => selectItem(item.href)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                      index === safeActiveIndex
                        ? "bg-brand-subtle text-brand-strong"
                        : "text-foreground hover:bg-muted/60",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                        index === safeActiveIndex
                          ? "border-brand-border/60 bg-background/80"
                          : "border-border/60 bg-muted/30",
                      )}
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {item.label}
                      </span>
                      {item.description ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.description}
                        </span>
                      ) : null}
                    </span>
                    <span className="shrink-0 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {item.section}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
            <span>Navigate with ↑ ↓ · Enter to open</span>
            <Link
              href="/docs"
              onClick={() => setOpen(false)}
              className="font-medium text-brand-strong transition-colors hover:text-brand-strong/80"
            >
              View docs
            </Link>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
