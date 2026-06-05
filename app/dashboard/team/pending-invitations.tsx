"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Mail, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { revokeInvite } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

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
        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-card/50 px-6 py-10 text-center">
        <div className="flex size-10 items-center justify-center rounded-full border border-border/60 bg-muted/50 text-muted-foreground">
          <Mail className="size-5" />
        </div>
        <p className="text-sm text-muted-foreground">
          No pending invitations.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 hover:bg-transparent">
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Email
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Role
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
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
          {invitations.map((inv) => (
            <TableRow
              key={inv.invitationId}
              className="border-border/60 transition-colors hover:bg-muted/30"
            >
              <TableCell className="py-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
                    <Mail className="size-4" />
                  </div>
                  <span className="font-medium text-foreground">
                    {inv.email}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant={inv.role === "admin" ? "default" : "secondary"}>
                  {inv.role}
                </Badge>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {formatDate(inv.createdAt)}
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {formatDate(inv.expiresAt)}
              </TableCell>
              <TableCell className="text-right">
                <RevokeButton invitationId={inv.invitationId} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
