"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  LayoutDashboard,
  Route,
  Shield,
  Sparkles,
  ScrollText,
  Library,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { DocsSearch } from "./docs-search";
import { navigateToDocPage } from "./docs-navigation";
import {
  buildDocNavTree,
  DOC_PAGES,
  type DocPageMeta,
  type DocSectionId,
} from "./docs-pages";

const SECTION_ICONS: Record<DocSectionId, LucideIcon> = {
  start: BookOpen,
  dashboard: LayoutDashboard,
  routing: Route,
  governance: Shield,
  capabilities: Sparkles,
  observability: ScrollText,
  reference: Library,
};

const NAV_TREE = buildDocNavTree();

function sectionContainsPage(sectionId: DocSectionId, active: string): boolean {
  return NAV_TREE.some(
    (s) =>
      s.section.id === sectionId &&
      s.groups.some((g) => g.items.some((p) => p.id === active)),
  );
}

function NavLink({ item, active }: { item: DocPageMeta; active: string }) {
  const isActive = active === item.id;
  return (
    <li className="relative">
      {isActive && (
        <span className="pointer-events-none absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r-full bg-brand" />
      )}
      <a
        href={`#${item.id}`}
        aria-current={isActive ? "page" : undefined}
        onClick={(e) => {
          e.preventDefault();
          navigateToDocPage(item.id);
        }}
        className={cn(
          "block rounded-lg py-2 pl-3 pr-2 text-[13px] leading-snug transition-all duration-150",
          isActive
            ? "bg-brand-subtle/90 font-medium text-brand-strong shadow-sm ring-1 ring-brand-border/30 dark:text-brand"
            : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
        )}
      >
        {item.label}
      </a>
    </li>
  );
}

function NavSection({
  sectionId,
  label,
  description,
  groups,
  active,
  open,
  onToggle,
}: {
  sectionId: DocSectionId;
  label: string;
  description: string;
  groups: { group: string; items: DocPageMeta[] }[];
  active: string;
  open: boolean;
  onToggle: () => void;
}) {
  const Icon = SECTION_ICONS[sectionId];
  const hasActivePage = sectionContainsPage(sectionId, active);
  const showSubGroups = groups.length > 1;

  return (
    <div
      className={cn(
        "rounded-xl border transition-all duration-200",
        hasActivePage
          ? "border-brand-border/50 bg-brand-subtle/15 shadow-sm"
          : "border-border/40 bg-card/40",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          "flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors",
          "hover:bg-accent/40",
        )}
      >
        <span
          className={cn(
            "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md",
            hasActivePage
              ? "bg-brand-subtle text-brand-strong"
              : "bg-muted text-muted-foreground",
          )}
        >
          <Icon className="size-3.5" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-1">
            <span className="text-[13px] font-semibold text-foreground">
              {label}
            </span>
            <ChevronDown
              className={cn(
                "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
                open && "rotate-180",
              )}
              aria-hidden
            />
          </span>
          {open ? (
            <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
              {description}
            </span>
          ) : null}
        </span>
      </button>

      {open ? (
        <div className="space-y-3 px-2 pb-2.5 pt-0">
          {groups.map((group) => (
            <div key={group.group}>
              {showSubGroups ? (
                <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/55">
                  {group.group}
                </p>
              ) : null}
              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavLink key={item.id} item={item} active={active} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// Desktop: grouped, collapsible table of contents.
export function DocsNav({ active }: { active: string }) {
  const activeSection = useMemo(
    () => DOC_PAGES.find((p) => p.id === active)?.section ?? "start",
    [active],
  );

  const [openSections, setOpenSections] = useState<Set<DocSectionId>>(() => {
    const initial = new Set<DocSectionId>([activeSection]);
    // Keep adjacent sections open on first load for discoverability.
    const idx = NAV_TREE.findIndex((s) => s.section.id === activeSection);
    if (idx > 0) initial.add(NAV_TREE[idx - 1].section.id);
    if (idx < NAV_TREE.length - 1) initial.add(NAV_TREE[idx + 1].section.id);
    return initial;
  });

  // When navigating via hash, ensure the active section stays expanded.
  useEffect(() => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.add(activeSection);
      return next;
    });
  }, [activeSection]);

  const toggleSection = (id: DocSectionId) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <nav aria-label="Documentation" className="hidden flex-col gap-2.5 lg:flex">
      <div className="mb-2 space-y-3 px-1">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70">
            Documentation
          </p>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
            {NAV_TREE.length} sections · {DOC_PAGES.length} topics
          </p>
        </div>
        <DocsSearch active={active} />
      </div>
      {NAV_TREE.map(({ section, groups }) => (
        <NavSection
          key={section.id}
          sectionId={section.id}
          label={section.label}
          description={section.description}
          groups={groups}
          active={active}
          open={openSections.has(section.id)}
          onToggle={() => toggleSection(section.id)}
        />
      ))}
    </nav>
  );
}

// Mobile: grouped native select with section · group labels.
export function DocsMobileNav({ active }: { active: string }) {
  return (
    <div className="flex flex-col gap-3 lg:hidden">
      <DocsSearch active={active} />
      <div className="flex flex-col gap-1.5">
      <label
        htmlFor="docs-mobile-nav"
        className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/70"
      >
        Jump to topic
      </label>
      <select
        id="docs-mobile-nav"
        value={active}
        onChange={(e) => {
          navigateToDocPage(e.target.value);
        }}
        className="w-full rounded-xl border border-border/80 bg-card/90 px-3 py-2.5 text-sm font-medium text-foreground shadow-sm outline-none backdrop-blur-sm focus-visible:ring-2 focus-visible:ring-brand/30"
      >
        {NAV_TREE.map(({ section, groups }) => (
          <optgroup key={section.id} label={section.label}>
            {groups.flatMap((group) =>
              group.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {groups.length > 1
                    ? `${group.group} · ${item.label}`
                    : item.label}
                </option>
              )),
            )}
          </optgroup>
        ))}
      </select>
      </div>
    </div>
  );
}
