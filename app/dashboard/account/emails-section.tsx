"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Mail, Trash2 } from "lucide-react";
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
import { removeEmail } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

export type EmailRow = {
  emailAddressId: string;
  emailAddress: string;
  isPrimary: boolean;
  isVerified: boolean;
};

function RemoveButton({ emailAddressId }: { emailAddressId: string }) {
  const [state, formAction, isPending] = useActionState<ActionState, FormData>(
    removeEmail,
    INITIAL_STATE,
  );

  useEffect(() => {
    if (state.success) toast.success(state.success);
    else if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction}>
      <input type="hidden" name="emailAddressId" value={emailAddressId} />
      <Button
        type="submit"
        variant="ghost"
        size="sm"
        disabled={isPending}
        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
      >
        <Trash2 className="size-3.5" />
        {isPending ? "Removing…" : "Remove"}
      </Button>
    </form>
  );
}

export function EmailsSection({ emails }: { emails: EmailRow[] }) {
  if (emails.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/50 px-4 py-12 text-center text-sm text-muted-foreground">
        No email addresses on this account.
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
              Status
            </TableHead>
            <TableHead className="h-10 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {emails.map((e) => (
            <TableRow
              key={e.emailAddressId}
              className="border-border/60 transition-colors hover:bg-muted/30"
            >
              <TableCell className="py-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
                    <Mail className="size-4" />
                  </div>
                  <span className="font-medium text-foreground">
                    {e.emailAddress}
                  </span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex flex-wrap gap-1.5">
                  {e.isPrimary && <Badge>Primary</Badge>}
                  <Badge variant={e.isVerified ? "secondary" : "outline"}>
                    {e.isVerified ? "Verified" : "Unverified"}
                  </Badge>
                </div>
              </TableCell>
              <TableCell className="text-right">
                {e.isPrimary ? (
                  <span className="text-xs text-muted-foreground">—</span>
                ) : (
                  <RemoveButton emailAddressId={e.emailAddressId} />
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
