import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("mediaforge-sidebar-collapsed") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    function syncCollapsed(event: Event) {
      if (event instanceof CustomEvent && typeof event.detail === "boolean") {
        setCollapsed(event.detail);
        return;
      }
      try {
        setCollapsed(window.localStorage.getItem("mediaforge-sidebar-collapsed") === "true");
      } catch {
        setCollapsed(false);
      }
    }
    window.addEventListener("mediaforge-sidebar-change", syncCollapsed);
    return () => window.removeEventListener("mediaforge-sidebar-change", syncCollapsed);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="fixed inset-y-0 left-0 z-30 hidden lg:block">
        <Sidebar />
      </div>
      <div
        className={collapsed ? "min-h-screen lg:pl-[78px]" : "min-h-screen lg:pl-[260px]"}
        id="app-content"
      >
        <Header />
        <main className="mx-auto w-full max-w-[1260px] px-4 pb-10 pt-5 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
