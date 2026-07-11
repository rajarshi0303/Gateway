"use client";

import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { toast } from "sonner";
import { Search, Trash2, Users } from "lucide-react";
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
import { Input } from "@/components/ui/input";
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
import { RoleBadge } from "./role-badge";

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
        className="size-9 shrink-0 rounded-full border border-border/60 object-cover ring-2 ring-background"
      />
    );
  }
  return (
    <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-brand-border bg-brand-subtle text-xs font-semibold text-brand-strong ring-2 ring-background">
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
    return <RoleBadge role={member.role} />;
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
        <SelectTrigger className="h-8 w-[7.5rem] text-xs">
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
          className="h-8 gap-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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

function sortMembers(members: MemberRow[]): MemberRow[] {
  return [...members].sort((a, b) => {
    if (a.role !== b.role) {
      return a.role === "admin" ? -1 : 1;
    }
    return displayName(a).localeCompare(displayName(b));
  });
}

export function MembersTable({
  members,
  currentUserId,
}: {
  members: MemberRow[];
  currentUserId: string;
}) {
  const [query, setQuery] = useState("");

  const filteredMembers = useMemo(() => {
    const sorted = sortMembers(members);
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter((m) => {
      const name = displayName(m).toLowerCase();
      return name.includes(q) || m.email.toLowerCase().includes(q);
    });
  }, [members, query]);

  if (members.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border/60 bg-muted/20 px-6 py-12 text-center">
        <div className="flex size-11 items-center justify-center rounded-full border border-border/60 bg-muted/50 text-muted-foreground">
          <Users className="size-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground">No members yet</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Invite your first teammate using the form above.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-surface overflow-hidden rounded-xl border border-border/50">
      {members.length > 3 ? (
        <div className="border-b border-border/60 px-4 py-3">
          <div className="relative max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search members…"
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>
      ) : null}

      <Table>
        <TableHeader>
          <TableRow className="border-border/60 hover:bg-transparent">
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Member
            </TableHead>
            <TableHead className="h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Role
            </TableHead>
            <TableHead className="hidden h-10 text-[11px] font-medium uppercase tracking-wider text-muted-foreground sm:table-cell">
              Joined
            </TableHead>
            <TableHead className="h-10 text-right text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Action
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredMembers.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={4}
                className="py-10 text-center text-sm text-muted-foreground"
              >
                No members match &ldquo;{query}&rdquo;.
              </TableCell>
            </TableRow>
          ) : (
            filteredMembers.map((m) => {
              const isSelf = m.userId === currentUserId;
              return (
                <TableRow
                  key={m.membershipId}
                  className="border-border/60 transition-colors hover:bg-muted/30"
                >
                  <TableCell className="py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar member={m} />
                      <div className="flex min-w-0 flex-col">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-medium text-foreground">
                            {displayName(m)}
                          </span>
                          {isSelf ? (
                            <span className="rounded-full border border-brand-border/60 bg-brand-subtle/60 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-brand-strong">
                              You
                            </span>
                          ) : null}
                        </div>
                        <span className="truncate text-xs text-muted-foreground">
                          {m.email}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <RoleSelect member={m} isSelf={isSelf} />
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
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
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}
