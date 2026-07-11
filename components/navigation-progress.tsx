"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { usePathname } from "next/navigation";

import { AxionLogo, AxionLogoImage } from "@/components/axion-logo";
import { cn } from "@/lib/utils";

type NavigationState = {
  active: boolean;
  /** Bumps on each start so animations remount cleanly. */
  generation: number;
};

const LOGO_REVEAL_MS = 140;
const COMPLETE_MS = 280;
const SAFETY_TIMEOUT_MS = 12_000;

let navigationState: NavigationState = { active: false, generation: 0 };
const serverSnapshot: NavigationState = { active: false, generation: 0 };
const listeners = new Set<() => void>();
/** Last pathname we saw — used to ignore hash/query-only popstate (e.g. /docs#topic). */
let trackedPathname =
  typeof window !== "undefined" ? window.location.pathname : "";

function emit() {
  for (const listener of listeners) listener();
}

/** Signal an impending client-side route change (e.g. `router.push`). */
export function startRouteTransition() {
  navigationState = {
    active: true,
    generation: navigationState.generation + 1,
  };
  emit();
}

function stopRouteTransition() {
  if (!navigationState.active) return;
  navigationState = { ...navigationState, active: false };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  return navigationState;
}

function getServerSnapshot() {
  return serverSnapshot;
}

function resolveUrl(href: string): URL | null {
  try {
    return new URL(href, window.location.href);
  } catch {
    return null;
  }
}

function shouldTrackInternalNavigation(url: URL) {
  if (url.origin !== window.location.origin) return false;
  // Query/hash-only updates (filters, tabs) should stay silent.
  if (url.pathname === window.location.pathname) return false;
  return true;
}

function onPopState() {
  const nextPathname = window.location.pathname;
  // Hash- or query-only history steps (docs sidebar, in-page anchors) fire
  // popstate in Next.js but do not change pathname — skip the route loader.
  if (nextPathname === trackedPathname) return;
  trackedPathname = nextPathname;
  startRouteTransition();
}

function onDocumentClick(event: MouseEvent) {
  if (event.defaultPrevented) return;
  if (event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const target = event.target;
  if (!(target instanceof Element)) return;

  const anchor = target.closest("a");
  if (!(anchor instanceof HTMLAnchorElement)) return;
  if (anchor.hasAttribute("download")) return;

  const targetAttr = anchor.getAttribute("target");
  if (targetAttr && targetAttr !== "_self") return;

  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#")) return;

  const url = resolveUrl(href);
  if (!url || !shouldTrackInternalNavigation(url)) return;

  startRouteTransition();
}

/**
 * Calm global route-change feedback: soft centered Axion breath + thin top bar.
 * Covers Next `<Link>` clicks, browser history, and explicit `startRouteTransition()`.
 */
export function NavigationProgress() {
  const pathname = usePathname();
  const nav = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const [completing, setCompleting] = useState(false);
  const [showLogo, setShowLogo] = useState(false);
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    document.addEventListener("click", onDocumentClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      document.removeEventListener("click", onDocumentClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  useEffect(() => {
    trackedPathname = pathname;

    if (pathnameRef.current === pathname) return;
    pathnameRef.current = pathname;

    if (!navigationState.active) return;

    setCompleting(true);
    setShowLogo(false);

    const timer = setTimeout(() => {
      stopRouteTransition();
      setCompleting(false);
    }, COMPLETE_MS);

    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (!nav.active) {
      setShowLogo(false);
      return;
    }

    setCompleting(false);
    const reveal = setTimeout(() => setShowLogo(true), LOGO_REVEAL_MS);
    const safety = setTimeout(() => {
      stopRouteTransition();
      setCompleting(false);
      setShowLogo(false);
    }, SAFETY_TIMEOUT_MS);

    return () => {
      clearTimeout(reveal);
      clearTimeout(safety);
    };
  }, [nav.active, nav.generation]);

  const barVisible = nav.active || completing;
  const logoVisible = showLogo && nav.active && !completing;

  return (
    <div
      aria-hidden={!barVisible}
      aria-busy={nav.active}
      className="pointer-events-none fixed inset-0 z-110"
    >
      <div role="status" aria-live="polite" className="sr-only">
        {nav.active ? "Loading page" : ""}
      </div>

      {/* Thin top cue — immediate, low-contrast */}
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-px overflow-hidden transition-opacity duration-300",
          barVisible ? "opacity-100" : "opacity-0",
        )}
      >
        {barVisible ? (
          <div
            key={nav.generation}
            className={cn(
              "axion-nav-progress-bar absolute inset-y-0 left-0 h-full w-full origin-left",
              "bg-linear-to-r from-transparent via-brand to-transparent",
              completing && "axion-nav-progress-bar--complete",
            )}
          />
        ) : null}
      </div>

      {/* Soft veil + floating mark (no card / orbit) */}
      <div
        className={cn(
          "absolute inset-0 flex items-center justify-center",
          "bg-background/40 backdrop-blur-sm transition-opacity duration-300 ease-out",
          "dark:bg-background/50",
          logoVisible ? "opacity-100" : "opacity-0",
        )}
      >
        <div
          className={cn(
            "flex flex-col items-center gap-3.5 transition-[opacity,transform] duration-300 ease-out",
            logoVisible
              ? "translate-y-0 scale-100 opacity-100"
              : "pointer-events-none translate-y-1 scale-[0.98] opacity-0",
          )}
        >
          <div className="relative flex size-16 items-center justify-center">
            <span
              aria-hidden
              className="axion-nav-soft-glow absolute inset-[-30%] rounded-full"
            />
            <div className="axion-nav-breathe relative z-10">
              <AxionLogoImage size={48} />
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <AxionLogo size="sm" className="opacity-90" />
            <span
              aria-hidden
              className="axion-nav-dots flex items-center gap-1.5"
            >
              <span className="size-1 rounded-full bg-brand/70" />
              <span className="size-1 rounded-full bg-brand/70" />
              <span className="size-1 rounded-full bg-brand/70" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
