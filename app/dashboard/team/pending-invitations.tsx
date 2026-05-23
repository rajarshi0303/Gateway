"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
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
        variant="outline"
        size="sm"
        disabled={isPending}
      >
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
      <div className="rounded-md border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        No pending invitations.
      </div>
    );
  }

  return (
    <div className="rounded-md border border-zinc-200 dark:border-zinc-800">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Sent</TableHead>
            <TableHead>Expires</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {invitations.map((inv) => (
            <TableRow key={inv.invitationId}>
              <TableCell className="font-medium">{inv.email}</TableCell>
              <TableCell>
                <Badge variant={inv.role === "admin" ? "default" : "secondary"}>
                  {inv.role}
                </Badge>
              </TableCell>
              <TableCell>{formatDate(inv.createdAt)}</TableCell>
              <TableCell>{formatDate(inv.expiresAt)}</TableCell>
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
