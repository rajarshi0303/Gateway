import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { PromptAnalyticsContent } from "../../../prompt-analytics-content";

export default async function PromptAnalyticsPage() {
  await syncUser();
  await syncOrganization();

  return <PromptAnalyticsContent />;
}
