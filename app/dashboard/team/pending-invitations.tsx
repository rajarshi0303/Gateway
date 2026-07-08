"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Clock, Mail, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { revokeInvite } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";
import { RoleBadge } from "./role-badge";

export type InvitationRow = {
  invitationId: string;
  email: string;
  role: "admin" | "member";
  createdAt: number;
  expiresAt: number | null;
};

function formatDate(ms: number | null): string {
  if (!ms) return "—";
  return new Date(ms).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function expiryStatus(expiresAt: number | null): {
  label: string;
  tone: "default" | "warning" | "muted";
} {
  if (!expiresAt) return { label: "—", tone: "muted" };

  const daysLeft = Math.ceil((expiresAt - Date.now()) / 86_400_000);

  if (daysLeft <= 0) {
    return { label: "Expired", tone: "warning" };
  }
  if (daysLeft === 1) {
    return { label: "Expires tomorrow", tone: "warning" };
  }
  if (daysLeft <= 3) {
    return { label: `${daysLeft} days left`, tone: "warning" };
  }
  return { label: formatDate(expiresAt), tone: "default" };
}

function RevokeButton({ invitationId }: { invitationId: string }) {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    revokeInvite,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.success) toast.success(state.success);
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction}>
      <input type="hidden" name="invitationId" value={invitationId} />
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={isPending}
        className="h-8 gap-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      >
        <X className="size-3.5" />
        {isPending ? "Revoking…" : "Revoke"}
      </Button>
    </form>
  );
}

export function PendingInvitations({
  invitations,
}: {
  invitations: InvitationRow[];
}) {
  if (invitations.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 bg-muted/20 px-6 py-10 text-center">
        <div className="flex size-11 items-center justify-center rounded-full border border-border/60 bg-muted/50 text-muted-foreground">
          <Mail className="size-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">
            No pending invitations
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Invitations you send will appear here until accepted or revoked.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-surface overflow-hidden rounded-xl border border-border/50">
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 hover:bg-transparent">
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Email
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Role
            </TableHead>
            <TableHead className="hidden h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
              Sent
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Expires
            </TableHead>
            <TableHead className="h-10 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invitations.map((inv) => {
            const expiry = expiryStatus(inv.expiresAt);
            return (
              <TableRow
                key={inv.invitationId}
                className="border-border/60 transition-colors hover:bg-muted/30"
              >
                <TableCell className="py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-amber-200/60 bg-amber-50/80 text-amber-600 dark:border-amber-800/40 dark:bg-amber-950/30 dark:text-amber-400">
                      <Mail className="size-3.5" />
                    </div>
                    <span className="truncate font-medium text-foreground">
                      {inv.email}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleBadge role={inv.role} />
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                  {formatDate(inv.createdAt)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    {expiry.tone === "warning" ? (
                      <Clock className="size-3 shrink-0 text-amber-600 dark:text-amber-400" />
                    ) : null}
                    <span
                      className={cn(
                        "text-sm",
                        expiry.tone === "warning"
                          ? "font-medium text-amber-700 dark:text-amber-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {expiry.label}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <RevokeButton invitationId={inv.invitationId} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
