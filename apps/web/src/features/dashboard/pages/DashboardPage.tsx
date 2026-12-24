import { DashboardHero } from "../components/DashboardHero";
import { QuickCreate } from "../components/QuickCreate";
import { RecentActivity } from "../components/RecentActivity";

export function DashboardPage() {
  return (
    <>
      <DashboardHero />
      <QuickCreate />
      <RecentActivity />
    </>
  );
}
