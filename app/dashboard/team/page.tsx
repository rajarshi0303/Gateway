import { auth, clerkClient } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Mail, UserPlus, Users } from "lucide-react";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { InviteForm } from "./invite-form";
import { MembersTable, type MemberRow } from "./members-table";
import {
  PendingInvitations,
  type InvitationRow,
} from "./pending-invitations";

type ClerkSystemRole = "org:admin" | "org:member";

function toUiRole(clerkRole: string | null | undefined): "admin" | "member" {
  return clerkRole === "org:admin" ? "admin" : "member";
}

export default async function TeamPage() {
  await syncUser();
  await syncOrganization();

  const { userId, orgId, orgRole } = await auth();
  if (!userId || !orgId) redirect("/dashboard");
  if (orgRole !== "org:admin") redirect("/dashboard");

  const client = await clerkClient();

  const [memberships, invitations] = await Promise.all([
    client.organizations.getOrganizationMembershipList({
      organizationId: orgId,
      limit: 500,
    }),
    client.organizations.getOrganizationInvitationList({
      organizationId: orgId,
      status: ["pending"],
      limit: 100,
    }),
  ]);

  const members: MemberRow[] = memberships.data.map((m) => ({
    membershipId: m.id,
    userId: m.publicUserData?.userId ?? "",
    email: m.publicUserData?.identifier ?? "(unknown)",
    firstName: m.publicUserData?.firstName ?? null,
    lastName: m.publicUserData?.lastName ?? null,
    imageUrl: m.publicUserData?.imageUrl ?? null,
    role: toUiRole(m.role as ClerkSystemRole),
    joinedAt: m.createdAt,
  }));

  const pending: InvitationRow[] = invitations.data.map((i) => ({
    invitationId: i.id,
    email: i.emailAddress,
    role: toUiRole(i.role as ClerkSystemRole),
    createdAt: i.createdAt,
    expiresAt: typeof i.expiresAt === "number" ? i.expiresAt : null,
  }));

  const adminCount = members.filter((m) => m.role === "admin").length;

  return (
    <main className="flex w-full flex-1 flex-col">
      {/* Branded page header */}
      <div className="border-b border-border/60 bg-linear-to-br from-brand-subtle/50 via-background to-background px-6 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl border border-brand-border/70 bg-linear-to-br from-brand-subtle to-brand-subtle/50 shadow-sm shadow-brand-border/30">
            <Users className="size-5 text-brand-strong" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-foreground">
              Team
            </h1>
            <p className="text-xs text-muted-foreground">
              Manage members and invitations · {members.length} {members.length === 1 ? "member" : "members"}{pending.length > 0 ? ` · ${pending.length} pending` : ""}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-6 sm:px-8">

      {/* ── Invite a user ── */}
      <section className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/60 px-6 py-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
            <UserPlus className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Invite a user
            </h2>
            <p className="text-sm text-muted-foreground">
              Send an email invitation to join your organization.
            </p>
          </div>
        </div>
        <div className="px-6 py-5">
          <InviteForm />
        </div>
      </section>

      {/* ── Pending invitations ── */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5 px-1">
          <Mail className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Pending invitations
          </h2>
          {pending.length > 0 ? (
            <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
              {pending.length}
            </span>
          ) : null}
        </div>
        <PendingInvitations invitations={pending} />
      </section>

      {/* ── Members ── */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5 px-1">
          <Users className="size-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Members
          </h2>
          <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {members.length}
          </span>
        </div>
        <MembersTable members={members} currentUserId={userId} />
      </section>
      </div>
    </main>
  );
}
