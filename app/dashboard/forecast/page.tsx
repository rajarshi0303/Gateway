import { redirect } from "next/navigation";

// Cost Forecast has been merged into Cost Analytics — budget status and spend
// projection live on /dashboard/cost when enforcement is enabled.
export default function ForecastPage() {
  redirect("/dashboard/cost");
}
