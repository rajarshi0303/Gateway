import Link from "next/link";

import { cn } from "@/lib/utils";

const WORDMARK_SIZE = {
  xs: "text-xs",
  sm: "text-sm",
  md: "text-lg",
  lg: "text-2xl",
  hero: "text-5xl leading-[1.05] sm:text-7xl",
} as const;

const MARK_SIZE = {
  sm: "size-7 rounded-md text-[11px]",
  md: "size-9 rounded-lg text-sm",
  lg: "size-11 rounded-xl text-base",
} as const;

type LogoSize = keyof typeof WORDMARK_SIZE;
type MarkSize = keyof typeof MARK_SIZE;

/** Home-page gradient wordmark — foreground → brand cyan. */
export function AxionLogo({
  size = "md",
  className,
}: {
  size?: LogoSize;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "bg-linear-to-b from-foreground via-foreground/90 to-brand bg-clip-text font-semibold tracking-tight text-transparent",
        WORDMARK_SIZE[size],
        className,
      )}
    >
      Axion
    </span>
  );
}

/** Square "A" mark for compact / collapsed chrome. */
export function AxionLogomark({
  size = "md",
  className,
}: {
  size?: MarkSize;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center bg-linear-to-br from-cyan-500 via-brand to-blue-600 font-bold text-white shadow-md shadow-brand-glow/50 ring-1 ring-brand-border/50",
        MARK_SIZE[size],
        className,
      )}
    >
      <span className="relative z-10 font-semibold tracking-tight">A</span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-t from-black/10 to-white/20"
      />
    </div>
  );
}

export function AxionLogoLink({
  href = "/",
  size = "md",
  showMark = false,
  markSize,
  className,
}: {
  href?: string;
  size?: LogoSize;
  showMark?: boolean;
  markSize?: MarkSize;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 transition-opacity hover:opacity-90", className)}
    >
      {showMark ? (
        <AxionLogomark size={markSize ?? (size === "hero" ? "lg" : "md")} />
      ) : null}
      <AxionLogo size={size} />
    </Link>
  );
}
