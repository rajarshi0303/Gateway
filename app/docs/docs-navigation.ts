import type { MouseEvent } from "react";

import { PAGE_IDS } from "./docs-pages";

export function scrollDocsMainToTop() {
  document.querySelector<HTMLElement>("[data-docs-main]")?.scrollTo({
    top: 0,
    left: 0,
  });
}

/** Navigate to a doc topic without the browser's native fragment scroll. */
export function navigateToDocPage(pageId: string) {
  if (!PAGE_IDS.has(pageId)) return;
  if (window.location.hash === `#${pageId}`) {
    scrollDocsMainToTop();
    return;
  }
  window.location.hash = pageId;
}

/** Intercept in-content links to other doc topics (e.g. href="#guardrails"). */
export function handleDocsPageLinkClick(event: MouseEvent<HTMLElement>) {
  const anchor = (event.target as HTMLElement).closest("a[href^='#']");
  if (!(anchor instanceof HTMLAnchorElement)) return;

  const pageId = decodeURIComponent(anchor.hash.slice(1));
  if (!PAGE_IDS.has(pageId)) return;

  event.preventDefault();
  navigateToDocPage(pageId);
}
