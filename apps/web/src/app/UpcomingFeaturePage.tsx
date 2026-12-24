import { Link, useLocation } from "react-router-dom";
import { navigationGroups } from "../config/navigation";

export function UpcomingFeaturePage() {
  const location = useLocation();
  const item = navigationGroups
    .flatMap((group) => group.items)
    .find((destination) => destination.to === location.pathname);
  const title = item?.label ?? "Feature";

  return (
    <section className="mx-auto mt-10 max-w-xl rounded-2xl border border-border/80 bg-surface/80 p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-violet-400">MediaForge</p>
      <h1 className="mt-2 text-2xl font-bold">{title}</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        This section is part of MediaForge AI&apos;s planned workspace. Its visual shell is
        available, while the feature functionality is not connected yet.
      </p>
      <Link
        to="/dashboard"
        className="mt-6 inline-flex h-10 items-center rounded-xl border border-violet-400/30 bg-violet-600/20 px-4 text-sm font-semibold text-white transition hover:bg-violet-600/30"
      >
        Return to dashboard
      </Link>
    </section>
  );
}
