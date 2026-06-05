"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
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

function initials(m: MemberRow): string {
  const first = m.firstName?.trim()?.[0];
  const last = m.lastName?.trim()?.[0];
  if (first || last) return `${first ?? ""}${last ?? ""}`.toUpperCase();
  return (m.email?.trim()?.[0] ?? "?").toUpperCase();
}

function Avatar({ member }: { member: MemberRow }) {
  if (member.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={member.imageUrl}
        alt={displayName(member)}
        className="size-9 shrink-0 rounded-full border border-border/60 object-cover"
      />
    );
  }
  return (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-subtle text-xs font-semibold text-brand-strong">
      {initials(member)}
    </div>
  );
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
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="size-3.5" />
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
      <div className="rounded-xl border border-dashed border-border bg-card/50 px-4 py-12 text-center text-sm text-muted-foreground">
        No members yet.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="border-border/60 hover:bg-transparent">
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Member
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Role
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Joined
            </TableHead>
            <TableHead className="h-10 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((m) => {
            const isSelf = m.userId === currentUserId;
            return (
              <TableRow
                key={m.membershipId}
                className="border-border/60 transition-colors hover:bg-muted/30"
              >
                <TableCell className="py-3">
                  <div className="flex items-center gap-3">
                    <Avatar member={m} />
                    <div className="flex flex-col">
                      <span className="font-medium text-foreground">
                        {displayName(m)}
                        {isSelf && (
                          <span className="ml-2 text-xs font-normal text-muted-foreground">
                            (you)
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {m.email}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <RoleSelect member={m} isSelf={isSelf} />
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(m.joinedAt)}
                </TableCell>
                <TableCell className="text-right">
                  {isSelf ? (
                    <span className="text-xs text-muted-foreground">—</span>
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
