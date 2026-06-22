import { cn } from "@/lib/utils";

type ProductMarkProps = {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses = {
  sm: "size-7 rounded-md text-[11px]",
  md: "size-9 rounded-lg text-sm",
  lg: "size-11 rounded-xl text-base",
};

export function ProductMark({
  label = "G",
  size = "md",
  className,
}: ProductMarkProps) {
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center bg-linear-to-br from-cyan-500 via-brand to-blue-600 font-bold text-white shadow-md shadow-brand-glow/50 ring-1 ring-brand-border/50",
        sizeClasses[size],
        className,
      )}
    >
      <span className="relative z-10">{label.charAt(0).toUpperCase()}</span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-t from-black/10 to-white/20"
      />
    </div>
  );
}
