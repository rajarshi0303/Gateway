"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export type AccountNavItem = {
  id: string;
  label: string;
};

export function AccountNav({ items }: { items: AccountNavItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");

  useEffect(() => {
    const sections = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-20% 0px -55% 0px",
        threshold: [0, 0.25, 0.5, 0.75, 1],
      },
    );

    for (const section of sections) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, [items]);

  return (
    <>
      {/* Mobile: horizontal scroll pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              activeId === item.id
                ? "border-brand-border/70 bg-brand-subtle text-brand-strong"
                : "border-border/60 bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </a>
        ))}
      </div>

      {/* Desktop: sticky sidebar nav */}
      <nav aria-label="Account sections" className="hidden lg:block">
        <div className="sticky top-24">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            On this page
          </p>
          <ul className="flex flex-col gap-0.5">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={cn(
                    "relative block rounded-lg px-3 py-2 text-sm transition-colors",
                    activeId === item.id
                      ? "bg-brand-subtle/70 font-medium text-brand-strong"
                      : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                  )}
                >
                  {activeId === item.id ? (
                    <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-strong" />
                  ) : null}
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </>
  );
}
