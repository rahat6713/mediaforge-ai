import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { CheckCircle2, CircleAlert, Clock3, MoreHorizontal, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import astronautAsset from "../../../assets/astronaut.webp";
import dubaiAsset from "../../../assets/dubai-skyline.webp";
import mountainAsset from "../../../assets/mountain.webp";
import { dashboardActivities, type DashboardActivity } from "../data/dashboard.fixtures";

const thumbnails = {
  dubai: dubaiAsset,
  mountain: mountainAsset,
  astronaut: astronautAsset,
};

function Status({ activity }: { activity: DashboardActivity }) {
  if (activity.status === "Completed") {
    return (
      <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Completed
      </span>
    );
  }
  if (activity.status === "Processing") {
    return (
      <span className="flex items-center gap-1.5 text-xs font-semibold text-violet-200">
        <RefreshCw className="h-4 w-4" aria-hidden="true" /> Processing
      </span>
    );
  }
  if (activity.status === "Failed") {
    return (
      <span className="flex items-center gap-1.5 text-xs font-semibold text-rose-300">
        <CircleAlert className="h-4 w-4" aria-hidden="true" /> Failed
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
      <Clock3 className="h-4 w-4" aria-hidden="true" /> Queued
    </span>
  );
}

function ActivityProgress({ activity }: { activity: DashboardActivity }) {
  const fill =
    activity.status === "Completed"
      ? "bg-gradient-to-r from-cyan-400 to-emerald-400"
      : activity.status === "Failed"
        ? "bg-rose-400"
        : activity.status === "Queued"
          ? "bg-slate-400"
          : "bg-gradient-to-r from-violet-500 to-blue-400";
  const valueDescription =
    activity.status === "Queued"
      ? "Not started; sample job is queued"
      : `${activity.progress}% at sample status ${activity.status.toLowerCase()}`;

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <div
        className="h-2 min-w-12 flex-1 overflow-hidden rounded-full bg-white/10"
        role="progressbar"
        aria-label={`${activity.title} sample progress`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={activity.progress}
        aria-valuetext={valueDescription}
      >
        <div className={`h-full rounded-full ${fill}`} style={{ width: `${activity.progress}%` }} />
      </div>
      <span className="w-10 shrink-0 text-right text-xs font-semibold text-[#D8DCF0]">
        {activity.progress}%
      </span>
    </div>
  );
}

export function RecentActivity() {
  return (
    <section className="mt-6" aria-labelledby="recent-heading">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 id="recent-heading" className="text-lg font-bold">
            Recent Activity
          </h2>
          <p className="mt-0.5 text-[11px] text-muted">Sample data · demonstration only</p>
        </div>
        <Link
          to="/jobs"
          className="flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm text-violet-200 hover:text-white"
        >
          View All <span aria-hidden="true">→</span>
        </Link>
      </div>

      {dashboardActivities.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-border/80 bg-[#101326]/75">
          {dashboardActivities.map((activity) => (
            <article
              key={activity.id}
              className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-border/70 px-3 py-3 last:border-b-0 sm:grid-cols-[64px_minmax(170px,1.1fr)_minmax(180px,.9fr)_auto] sm:px-4"
            >
              <img
                src={thumbnails[activity.thumbnail]}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-12 w-16 rounded-lg border border-white/10 object-cover"
              />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-foreground">{activity.title}</h3>
                <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#C2C7D9]">
                  <span>{activity.mediaType}</span>
                  <span aria-hidden="true" className="text-border">
                    ·
                  </span>
                  <span>{activity.duration}</span>
                  <span aria-hidden="true" className="text-border">
                    ·
                  </span>
                  <span>{activity.aspectRatio}</span>
                </p>
              </div>

              <div className="col-span-2 flex min-w-0 items-center gap-3 sm:col-span-1">
                <div className="hidden shrink-0 sm:block">
                  <Status activity={activity} />
                </div>
                <ActivityProgress activity={activity} />
              </div>

              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className="grid h-11 w-11 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white"
                    aria-label={`Actions for ${activity.title}`}
                  >
                    <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={6}
                    className="z-50 min-w-36 rounded-lg border border-border bg-[#111429] p-1 shadow-xl"
                  >
                    <DropdownMenu.Item
                      disabled
                      className="rounded-md px-3 py-2 text-sm text-muted opacity-70"
                    >
                      Details unavailable
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>

              <div className="col-span-2 flex items-center gap-3 sm:hidden">
                <Status activity={activity} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-border/80 bg-[#101326]/75 px-4 py-8 text-center text-sm text-muted">
          No recent activity to show.
        </p>
      )}
    </section>
  );
}
