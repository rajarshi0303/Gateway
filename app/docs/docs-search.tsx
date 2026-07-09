"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { navigateToDocPage } from "./docs-navigation";
import { DOC_PAGES, getPageSection } from "./docs-pages";

function matchScore(label: string, query: string): number {
  const l = label.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  if (l === q) return 100;
  if (l.startsWith(q)) return 80;
  if (l.includes(q)) return 50;
  return 0;
}

export function DocsSearch({ active }: { active: string }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    return DOC_PAGES.map((page) => ({
      page,
      section: getPageSection(page.id),
      score: matchScore(page.label, q),
    }))
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  }, [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const showDropdown = open && query.trim().length > 0;

  return (
    <div ref={rootRef} className="relative">
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl border bg-card/80 px-3 py-2 shadow-sm backdrop-blur-sm transition-shadow",
          open
            ? "border-brand-border/60 ring-2 ring-brand/20"
            : "border-border/60 hover:border-border",
        )}
      >
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          value={query}
          placeholder="Search docs…"
          aria-label="Search documentation"
          aria-expanded={showDropdown}
          aria-controls="docs-search-results"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="rounded-md p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="size-3.5" />
          </button>
        ) : (
          <kbd className="hidden rounded-md border border-border/80 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
            ⌘K
          </kbd>
        )}
      </div>

      {showDropdown ? (
        <ul
          id="docs-search-results"
          role="listbox"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 max-h-72 overflow-y-auto rounded-xl border border-border/80 bg-popover p-1.5 shadow-xl"
        >
          {results.length === 0 ? (
            <li className="px-3 py-4 text-center text-sm text-muted-foreground">
              No topics match &ldquo;{query}&rdquo;
            </li>
          ) : (
            results.map(({ page, section }) => (
              <li key={page.id} role="option" aria-selected={active === page.id}>
                <a
                  href={`#${page.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateToDocPage(page.id);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "flex flex-col gap-0.5 rounded-lg px-3 py-2.5 transition-colors",
                    active === page.id
                      ? "bg-brand-subtle/70 dark:bg-brand-subtle"
                      : "hover:bg-brand-subtle/35",
                  )}
                >
                  <span
                    className={cn(
                      "text-sm font-medium",
                      active === page.id
                        ? "text-brand-strong dark:text-brand"
                        : "text-foreground",
                    )}
                  >
                    {page.label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {section?.label}
                    {page.group !== section?.label ? ` · ${page.group}` : ""}
                  </span>
                </a>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
