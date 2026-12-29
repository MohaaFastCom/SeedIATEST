import { Dashboard } from "@/components/Dashboard";
import { SiteHeader } from "@/components/SiteHeader";

export const metadata = { title: "Dashboard | SeedAI" };

export default function DashboardPage() {
  return <><SiteHeader active="dashboard" /><main><Dashboard /></main></>;
}
