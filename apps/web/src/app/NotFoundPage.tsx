import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="mx-auto mt-10 max-w-xl rounded-2xl border border-border/80 bg-surface/80 p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-violet-400">404</p>
      <h1 className="mt-2 text-2xl font-bold">Page not found</h1>
      <p className="mt-3 text-sm text-muted">The requested MediaForge page does not exist.</p>
      <Link
        className="mt-6 inline-flex h-10 items-center rounded-xl border border-violet-400/30 bg-violet-600/20 px-4 text-sm font-semibold text-white"
        to="/dashboard"
      >
        Open dashboard
      </Link>
    </section>
  );
}
