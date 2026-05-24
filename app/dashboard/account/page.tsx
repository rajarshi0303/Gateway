import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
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
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-10 px-8 py-12">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Manage Account
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Update your profile, emails, password, and account settings.
        </p>
      </div>
        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              Profile image
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              This image appears in the header and across your account.
            </p>
          </div>
          <ProfileImageForm
            imageUrl={user.imageUrl ?? null}
            displayName={displayName}
          />
        </section>

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              Profile
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Update the name and username teammates see.
            </p>
          </div>
          <ProfileForm
            firstName={user.firstName ?? ""}
            lastName={user.lastName ?? ""}
            username={user.username ?? ""}
          />
        </section>

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              Email addresses
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Email addresses linked to your account. To add or verify a new
              email, use the account menu in the dashboard header.
            </p>
          </div>
          <EmailsSection emails={emails} />
        </section>

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              {user.passwordEnabled ? "Password" : "Set a password"}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {user.passwordEnabled
                ? "Change the password you use to sign in."
                : "You currently sign in with a social account. Add a password to also sign in with email."}
            </p>
          </div>
          <PasswordForm hasPassword={user.passwordEnabled} />
        </section>

        <section className="flex flex-col gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-black dark:text-zinc-50">
              Danger zone
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Deleting your account is permanent.
            </p>
          </div>
          <DeleteAccount expectedConfirm={confirmTarget} />
        </section>
    </main>
  );
}
