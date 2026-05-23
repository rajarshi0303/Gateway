"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { removeMember, updateMemberRole } from "./actions";
import { INITIAL_STATE, type ActionState } from "./action-state";

export type MemberRow = {
  membershipId: string;
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string | null;
  role: "admin" | "member";
  joinedAt: number;
};

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function displayName(m: MemberRow): string {
  const name = [m.firstName, m.lastName].filter(Boolean).join(" ").trim();
  return name || m.email;
}

function RoleSelect({
  member,
  isSelf,
}: {
  member: MemberRow;
  isSelf: boolean;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    updateMemberRole,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) toast.success(state.success);
    else if (state.error) toast.error(state.error);
  }, [state]);

  if (isSelf) {
    return (
      <Badge variant={member.role === "admin" ? "default" : "secondary"}>
        {member.role}
      </Badge>
    );
  }

  return (
    <form ref={formRef} action={formAction}>
      <input type="hidden" name="targetUserId" value={member.userId} />
      <Select
        name="role"
        defaultValue={member.role}
        onValueChange={(value) => {
          if (value === member.role) return;
          formRef.current?.requestSubmit();
        }}
      >
        <SelectTrigger className="w-32">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="member">Member</SelectItem>
          <SelectItem value="admin">Admin</SelectItem>
        </SelectContent>
      </Select>
    </form>
  );
}

function RemoveMemberDialog({ member }: { member: MemberRow }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    const formData = new FormData();
    formData.set("targetUserId", member.userId);
    startTransition(async () => {
      const result = await removeMember(INITIAL_STATE, formData);
      if (result.success) {
        toast.success(result.success);
        setOpen(false);
      } else if (result.error) {
        toast.error(result.error);
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          Remove
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove {displayName(member)}?</DialogTitle>
          <DialogDescription>
            They will lose access to this organization immediately. You can
            re-invite them later if needed.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={isPending}
          >
            {isPending ? "Removing…" : "Remove member"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function MembersTable({
  members,
  currentUserId,
}: {
  members: MemberRow[];
  currentUserId: string;
}) {
  if (members.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-zinc-200 px-4 py-6 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
        No members yet.
      </div>
    );
  }

  return (
    <div className="rounded-md border border-zinc-200 dark:border-zinc-800">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Joined</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((m) => {
            const isSelf = m.userId === currentUserId;
            return (
              <TableRow key={m.membershipId}>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="font-medium text-black dark:text-zinc-50">
                      {displayName(m)}
                      {isSelf && (
                        <span className="ml-2 text-xs font-normal text-zinc-500 dark:text-zinc-400">
                          (you)
                        </span>
                      )}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      {m.email}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleSelect member={m} isSelf={isSelf} />
                </TableCell>
                <TableCell>{formatDate(m.joinedAt)}</TableCell>
                <TableCell className="text-right">
                  {isSelf ? (
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">
                      —
                    </span>
                  ) : (
                    <RemoveMemberDialog member={m} />
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
