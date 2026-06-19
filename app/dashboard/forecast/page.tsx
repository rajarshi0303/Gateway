import { redirect } from "next/navigation";

// Cost Forecast has been merged into Cost Governance — one page for the full
// spend-management story (actual status, forecast, billing history, config).
export default function ForecastPage() {
  redirect("/dashboard/cost-governance");
}
