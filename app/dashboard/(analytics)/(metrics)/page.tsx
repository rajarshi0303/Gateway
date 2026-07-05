import { syncOrganization } from "@/lib/sync-organization";
import { syncUser } from "@/lib/sync-user";
import { RequestAnalyticsView } from "./request-analytics-view";

export default async function RequestAnalyticsPage() {
  await syncUser();
  await syncOrganization();

  return <RequestAnalyticsView />;
}
