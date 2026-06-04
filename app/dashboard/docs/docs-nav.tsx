"use client";

import { cn } from "@/lib/utils";
import { DOC_PAGES, type DocPageMeta } from "./docs-pages";

// Group the flat page list into ordered sections, preserving first-seen order.
function groupedPages(): { group: string; items: DocPageMeta[] }[] {
  const groups: { group: string; items: DocPageMeta[] }[] = [];
  for (const page of DOC_PAGES) {
    let bucket = groups.find((g) => g.group === page.group);
    if (!bucket) {
      bucket = { group: page.group, items: [] };
      groups.push(bucket);
    }
    bucket.items.push(page);
  }
  return groups;
}

const GROUPS = groupedPages();

// Desktop: a grouped, sticky table of contents. Navigation flips the URL hash,
// which the shell (DocsView) listens for to swap the visible page.
export function DocsNav({ active }: { active: string }) {
  return (
    <nav aria-label="Documentation" className="hidden flex-col gap-6 lg:flex">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70">
        Documentation
      </p>
      {GROUPS.map((group) => (
        <div key={group.group} className="flex flex-col gap-1.5">
          <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/60">
            {group.group}
          </p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const isActive = active === item.id;
              return (
                <li key={item.id} className="relative">
                  {isActive && (
                    <span className="pointer-events-none absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-brand" />
                  )}
                  <a
                    href={`#${item.id}`}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "block rounded-md px-2 py-1.5 text-[13px] transition-colors",
                      isActive
                        ? "bg-brand-subtle font-medium text-brand-strong dark:text-brand"
                        : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

// Mobile: a single native select that mirrors the same grouped structure.
export function DocsMobileNav({ active }: { active: string }) {
  return (
    <div className="flex flex-col gap-1.5 lg:hidden">
      <label
        htmlFor="docs-mobile-nav"
        className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/70"
      >
        Documentation
      </label>
      <select
        id="docs-mobile-nav"
        value={active}
        onChange={(e) => {
          window.location.hash = e.target.value;
        }}
        className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {GROUPS.map((group) => (
          <optgroup key={group.group} label={group.group}>
            {group.items.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </div>
  );
}
