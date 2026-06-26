"use client";

import { useEffect, useState } from "react";
import { ListTree } from "lucide-react";

import { cn } from "@/lib/utils";

type TocItem = { id: string; text: string };

function slugify(text: string, index: number) {
  const base =
    text
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-") || `section-${index}`;
  return `doc-${base}`;
}

/** On-page table of contents — built from h3 headings in the active topic. */
export function DocsToc({ active }: { active: string }) {
  const [items, setItems] = useState<TocItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const main = document.querySelector<HTMLElement>("[data-docs-main]");
    if (!main) return;

    const headings = Array.from(main.querySelectorAll("h3"));
    const next: TocItem[] = headings.map((el, i) => {
      const text = el.textContent?.trim() ?? "";
      const id = el.id || slugify(text, i);
      if (!el.id) el.id = id;
      return { id, text };
    });
    setItems(next);
    setActiveId(next[0]?.id ?? null);
  }, [active]);

  useEffect(() => {
    if (items.length === 0) return;

    const main = document.querySelector<HTMLElement>("[data-docs-main]");
    if (!main) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) setActiveId(visible[0].target.id);
      },
      { root: main, rootMargin: "-20% 0px -70% 0px", threshold: 0 },
    );

    for (const item of items) {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  if (items.length < 2) return null;

  return (
    <nav aria-label="On this page">
      <div className="mb-3 flex items-center gap-2 px-1">
        <ListTree className="size-3.5 text-brand-strong" aria-hidden />
        <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          On this page
        </p>
      </div>
      <ul className="flex flex-col gap-0.5 border-l border-border/60 pl-3">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                const main = document.querySelector<HTMLElement>(
                  "[data-docs-main]",
                );
                const target = document.getElementById(item.id);
                if (!main || !target) return;
                const top =
                  target.getBoundingClientRect().top -
                  main.getBoundingClientRect().top +
                  main.scrollTop;
                main.scrollTo({ top, behavior: "smooth" });
              }}
              className={cn(
                "block border-l-2 py-1 pl-3 -ml-3 text-[13px] leading-snug transition-colors",
                activeId === item.id
                  ? "border-brand font-medium text-brand-strong"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              {item.text.replace(/\s+/g, " ")}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
