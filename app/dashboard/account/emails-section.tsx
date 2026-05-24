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
      <Button type="submit" variant="outline" size="sm" disabled={isPending}>
        {isPending ? "Removing…" : "Remove"}
      </Button>
    </form>
  );
}

export function EmailsSection({ emails }: { emails: EmailRow[] }) {
  if (emails.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        No email addresses on this account.
      </div>
    );
  }

  return (
    <div className="rounded-md border border-zinc-200 dark:border-zinc-800">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {emails.map((e) => (
            <TableRow key={e.emailAddressId}>
              <TableCell className="font-medium text-black dark:text-zinc-50">
                {e.emailAddress}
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
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    —
                  </span>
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
