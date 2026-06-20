import Image from "next/image";
import { CalendarDays, Mail, ShieldCheck, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type AccountOverviewProps = {
  imageUrl: string | null;
  displayName: string;
  username: string | null;
  primaryEmail: string;
  emailVerified: boolean;
  passwordEnabled: boolean;
  memberSince: number | null;
};

function initials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase() || "?";
}

function formatMemberSince(timestamp: number | null): string {
  if (!timestamp) return "Recently joined";
  return new Intl.DateTimeFormat(undefined, {
    month: "long",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function AccountOverview({
  imageUrl,
  displayName,
  username,
  primaryEmail,
  emailVerified,
  passwordEnabled,
  memberSince,
}: AccountOverviewProps) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-br from-brand-subtle/40 via-transparent to-transparent dark:from-brand-subtle/20" />
      <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand-subtle/30 blur-3xl" />

      <div className="relative flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <div className="relative shrink-0">
            <div className="absolute -inset-1 rounded-full bg-linear-to-br from-brand-border/60 to-brand-subtle/40 blur-sm" />
            <div className="relative flex size-20 items-center justify-center overflow-hidden rounded-full border-2 border-background bg-brand-subtle ring-2 ring-brand-border/40">
              {imageUrl ? (
                <Image
                  src={imageUrl}
                  alt={displayName}
                  width={80}
                  height={80}
                  className="size-20 object-cover"
                  unoptimized
                />
              ) : (
                <span className="text-xl font-semibold text-brand-strong">
                  {initials(displayName)}
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">
                {displayName}
              </h2>
              {emailVerified ? (
                <Badge
                  variant="secondary"
                  className="gap-1 border-emerald-200/70 bg-emerald-50 text-emerald-700 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-400"
                >
                  <ShieldCheck className="size-3" />
                  Verified
                </Badge>
              ) : (
                <Badge variant="outline">Unverified</Badge>
              )}
            </div>

            <div className="mt-1.5 flex flex-col gap-1 text-sm text-muted-foreground">
              {username ? (
                <span className="flex items-center gap-1.5 truncate">
                  <UserRound className="size-3.5 shrink-0 opacity-70" />@
                  {username}
                </span>
              ) : null}
              <span className="flex items-center gap-1.5 truncate">
                <Mail className="size-3.5 shrink-0 opacity-70" />
                {primaryEmail}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
              "border-border/60 bg-background/80 text-muted-foreground backdrop-blur-sm",
            )}
          >
            <CalendarDays className="size-3.5 shrink-0" />
            Member since {formatMemberSince(memberSince)}
          </div>
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs",
              passwordEnabled
                ? "border-emerald-200/60 bg-emerald-50/80 text-emerald-700 dark:border-emerald-800/40 dark:bg-emerald-950/30 dark:text-emerald-400"
                : "border-border/60 bg-background/80 text-muted-foreground",
            )}
          >
            <ShieldCheck className="size-3.5 shrink-0" />
            {passwordEnabled ? "Password enabled" : "Social sign-in only"}
          </div>
        </div>
      </div>
    </div>
  );
}
