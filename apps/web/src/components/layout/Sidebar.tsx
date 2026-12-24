import { useState } from "react";
import { NavLink } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { navigationGroups } from "../../config/navigation";
import { cn } from "../../lib/utils";
import { BrandLogo } from "../common/BrandLogo";

interface SidebarProps {
  mobile?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ mobile = false, onNavigate }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => {
    if (mobile) return false;
    try {
      return window.localStorage.getItem("mediaforge-sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });

  function toggleCollapsed() {
    if (mobile) return;
    const next = !collapsed;
    setCollapsed(next);
    try {
      window.localStorage.setItem("mediaforge-sidebar-collapsed", String(next));
    } catch {
      // Local storage is optional; the layout remains usable when unavailable.
    }
    window.dispatchEvent(new CustomEvent("mediaforge-sidebar-change", { detail: next }));
  }

  return (
    <aside
      className={cn(
        "relative flex h-full min-h-0 flex-col border-r border-border/80 bg-sidebar",
        collapsed && !mobile ? "w-[78px]" : "w-[260px]",
        mobile && "w-[280px]",
      )}
    >
      <div
        className={cn(
          "flex h-[72px] items-center border-b border-border/70",
          collapsed && !mobile ? "justify-center px-2" : "px-5",
        )}
      >
        <BrandLogo collapsed={collapsed && !mobile} />
      </div>

      <nav
        id={mobile ? "mobile-primary-navigation" : "desktop-primary-navigation"}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4"
        aria-label="Primary navigation"
      >
        {navigationGroups.map((group) => (
          <section key={group.label} className="mb-5">
            {!collapsed || mobile ? (
              <h2 className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.08em] text-violet-400/80">
                {group.label}
              </h2>
            ) : (
              <div className="mb-2 h-px bg-border/70" />
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={collapsed && !mobile ? item.label : undefined}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "flex h-11 items-center rounded-lg text-sm transition",
                        collapsed && !mobile ? "justify-center px-0" : "gap-3 px-3",
                        isActive
                          ? "border border-violet-400/25 bg-gradient-to-r from-violet-600/70 to-violet-500/35 text-white shadow-[0_0_18px_rgba(139,92,246,.12)]"
                          : "border border-transparent text-[#B8BDD2] hover:border-white/5 hover:bg-white/[0.04] hover:text-white",
                      )
                    }
                    aria-label={collapsed && !mobile ? item.label : undefined}
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                    {(!collapsed || mobile) && <span>{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      {!mobile && (
        <button
          type="button"
          onClick={toggleCollapsed}
          className="absolute right-[-18px] top-[84px] z-10 grid h-10 w-10 place-items-center rounded-full border border-border bg-[#15182a] text-muted shadow-lg transition hover:border-violet-400/40 hover:text-white"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          aria-controls="desktop-primary-navigation"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      )}
    </aside>
  );
}
