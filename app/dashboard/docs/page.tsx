import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { DocsView } from "./docs-view";

export default async function DocsPage() {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) redirect("/dashboard");

  return <DocsView />;
}
