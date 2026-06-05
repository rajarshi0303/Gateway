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
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
      {/* ── Page header ── */}
      <header className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-7 shadow-sm">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/5 blur-3xl dark:bg-amber-400/8" />
        <div className="relative flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-subtle text-brand-strong">
            <Users className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Team
              </h1>
              <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {members.length} {members.length === 1 ? "member" : "members"}
              </span>
              {adminCount > 0 ? (
                <span className="rounded-full border border-border/60 bg-muted/50 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {adminCount} {adminCount === 1 ? "admin" : "admins"}
                </span>
              ) : null}
              {pending.length > 0 ? (
                <span className="rounded-full border border-brand-border bg-brand-subtle px-2 py-0.5 text-[11px] font-medium text-brand-strong">
                  {pending.length} pending
                </span>
              ) : null}
            </div>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Manage members and invitations for your organization.
            </p>
          </div>
        </div>
      </header>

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
    </main>
  );
}
