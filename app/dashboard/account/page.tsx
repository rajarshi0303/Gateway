import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { ImageIcon, Lock, Mail, TriangleAlert, UserRound } from "lucide-react";
import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { DeleteAccount } from "./delete-account";
import { EmailsSection, type EmailRow } from "./emails-section";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";
import { ProfileImageForm } from "./profile-image-form";

export default async function AccountPage() {
  await syncUser();
  await syncOrganization();

  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  const user = await currentUser();
  if (!user) redirect("/dashboard");

  const primaryEmail =
    user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
      ?.emailAddress ?? "";

  const emails: EmailRow[] = user.emailAddresses.map((e) => ({
    emailAddressId: e.id,
    emailAddress: e.emailAddress,
    isPrimary: e.id === user.primaryEmailAddressId,
    isVerified: e.verification?.status === "verified",
  }));

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ").trim() ||
    user.username ||
    primaryEmail ||
    "User";

  const confirmTarget = user.username ?? primaryEmail;

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-8 sm:px-8">
      {/* ── Page header ── */}
      <header className="relative overflow-hidden rounded-xl border border-border/60 bg-card px-6 py-7 shadow-sm">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/5 blur-3xl dark:bg-amber-400/8" />
        <div className="relative flex items-start gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-subtle text-brand-strong">
            <UserRound className="size-5" />
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Manage account
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Update your profile, emails, password, and account settings.
            </p>
          </div>
        </div>
      </header>

      {/* ── Profile image ── */}
      <section className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/60 px-6 py-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
            <ImageIcon className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Profile image
            </h2>
            <p className="text-sm text-muted-foreground">
              This image appears in the header and across your account.
            </p>
          </div>
        </div>
        <div className="px-6 py-5">
          <ProfileImageForm
            imageUrl={user.imageUrl ?? null}
            displayName={displayName}
          />
        </div>
      </section>

      {/* ── Profile ── */}
      <section className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/60 px-6 py-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
            <UserRound className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Profile
            </h2>
            <p className="text-sm text-muted-foreground">
              Update the name and username teammates see.
            </p>
          </div>
        </div>
        <div className="px-6 py-5">
          <ProfileForm
            firstName={user.firstName ?? ""}
            lastName={user.lastName ?? ""}
            username={user.username ?? ""}
          />
        </div>
      </section>

      {/* ── Email addresses ── */}
      <section className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/60 px-6 py-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
            <Mail className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Email addresses
            </h2>
            <p className="text-sm text-muted-foreground">
              Email addresses linked to your account. To add or verify a new
              email, use the account menu in the dashboard header.
            </p>
          </div>
        </div>
        <div className="px-6 py-5">
          <EmailsSection emails={emails} />
        </div>
      </section>

      {/* ── Password ── */}
      <section className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-border/60 px-6 py-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/50 text-muted-foreground">
            <Lock className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {user.passwordEnabled ? "Password" : "Set a password"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {user.passwordEnabled
                ? "Change the password you use to sign in."
                : "You currently sign in with a social account. Add a password to also sign in with email."}
            </p>
          </div>
        </div>
        <div className="px-6 py-5">
          <PasswordForm hasPassword={user.passwordEnabled} />
        </div>
      </section>

      {/* ── Danger zone ── */}
      <section className="overflow-hidden rounded-xl border border-destructive/30 bg-card shadow-sm">
        <div className="flex items-start gap-3 border-b border-destructive/20 bg-destructive/5 px-6 py-5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-destructive/30 bg-destructive/10 text-destructive">
            <TriangleAlert className="size-4" />
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              Danger zone
            </h2>
            <p className="text-sm text-muted-foreground">
              Deleting your account is permanent.
            </p>
          </div>
        </div>
        <div className="px-6 py-5">
          <DeleteAccount expectedConfirm={confirmTarget} />
        </div>
      </section>
    </main>
  );
}
