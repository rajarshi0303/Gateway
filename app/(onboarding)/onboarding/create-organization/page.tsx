import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth/require-auth";
import { getCurrentOrg } from "@/lib/auth/get-org";
import CreateOrganizationForm from "./create-organization-form";

export default async function CreateOrganizationPage() {
  const user = await requireAuth();
  const current = await getCurrentOrg(user.id);
  if (current) redirect("/dashboard");

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 dark:bg-black">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Create your organization</CardTitle>
          <CardDescription>
            Set up an organization to start using the platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateOrganizationForm />
        </CardContent>
      </Card>
    </div>
  );
}
