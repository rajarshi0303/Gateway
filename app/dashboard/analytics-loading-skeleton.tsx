function PulseSlab({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl border border-border/50 bg-muted/40 ${className ?? ""}`}
    />
  );
}

function SectionLabel() {
  return (
    <div className="border-b border-border/60 pb-3">
      <div className="flex flex-col gap-1.5">
        <div className="h-3.5 w-28 animate-pulse rounded bg-muted/60" />
        <div className="h-2.5 w-44 animate-pulse rounded bg-muted/40" />
      </div>
    </div>
  );
}

export function AnalyticsLoadingSkeleton({
  kpiCount = 4,
}: {
  kpiCount?: number;
}) {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-4">
        <SectionLabel />
        <div
          className={
            kpiCount >= 5
              ? "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
              : "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4"
          }
        >
          {Array.from({ length: kpiCount }).map((_, index) => (
            <PulseSlab key={index} className="h-[76px]" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <SectionLabel />
        <div className="grid gap-4 lg:grid-cols-2">
          <PulseSlab className="h-[340px]" />
          <PulseSlab className="h-[340px]" />
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <SectionLabel />
        <div className="grid gap-4 lg:grid-cols-2">
          <PulseSlab className="h-[340px]" />
          <PulseSlab className="h-[340px]" />
        </div>
      </div>
    </div>
  );
}
