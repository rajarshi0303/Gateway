import { AnalyticsDataProvider } from "../../analytics-data-provider";

export default function MetricsAnalyticsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AnalyticsDataProvider>{children}</AnalyticsDataProvider>;
}
