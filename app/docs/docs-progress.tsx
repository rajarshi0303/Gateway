"use client";

import { useEffect, useState } from "react";

/** Thin brand bar — scroll progress through the active doc page. */
export function DocsProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const main = document.querySelector<HTMLElement>("[data-docs-main]");
    if (!main) return;

    const onScroll = () => {
      const scrollTop = main.scrollTop;
      const max = main.scrollHeight - main.clientHeight;
      setProgress(max > 0 ? Math.min(100, (scrollTop / max) * 100) : 0);
    };
    onScroll();
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => main.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 bg-border/40"
      aria-hidden
    >
      <div
        className="h-full bg-gradient-to-r from-brand via-brand-strong to-brand/70 transition-[width] duration-150 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
