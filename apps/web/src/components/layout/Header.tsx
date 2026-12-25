import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Avatar from "@radix-ui/react-avatar";
import { Bell, Search, Settings, User, X } from "lucide-react";
import { Link } from "react-router-dom";
import { navigationGroups, profileFixture } from "../../config/navigation";
import { cn } from "../../lib/utils";
import { BrandLogo } from "../common/BrandLogo";
import { Button } from "../ui/Button";
import { MobileNavigation } from "./MobileNavigation";
import { ConnectionStatus } from "./ConnectionStatus";

export function Header() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const destinations = useMemo(() => navigationGroups.flatMap((group) => group.items), []);
  const filteredDestinations = destinations.filter((item) =>
    item.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <header className="sticky top-0 z-40 flex h-[72px] items-center border-b border-border/80 bg-background/88 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex shrink-0 items-center sm:w-[180px] lg:hidden">
        <MobileNavigation />
        <div className="hidden sm:block">
          <BrandLogo />
        </div>
      </div>

      <Dialog.Root open={searchOpen} onOpenChange={setSearchOpen}>
        <Dialog.Trigger asChild>
          <button
            type="button"
            className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-lg border border-border/80 bg-[#111428] px-3 text-left text-sm text-muted shadow-inner transition hover:border-violet-400/30 sm:max-w-[360px]"
            aria-label="Search navigation destinations"
            aria-keyshortcuts="Control+K Meta+K"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden truncate sm:inline">Search destinations...</span>
            <span className="ml-auto hidden rounded-md border border-border bg-background px-2 py-1 text-[11px] text-muted md:inline">
              Ctrl/⌘ K
            </span>
          </button>
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
          <Dialog.Content
            className="fixed left-1/2 top-[12vh] z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 rounded-2xl border border-violet-400/20 bg-[#111429] p-3 shadow-[0_24px_80px_rgba(0,0,0,.55)]"
            aria-describedby={undefined}
          >
            <Dialog.Title className="sr-only">Search navigation destinations</Dialog.Title>
            <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3">
              <Search className="h-4 w-4 text-muted" aria-hidden="true" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-12 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted"
                placeholder="Search destinations..."
                aria-label="Search navigation destinations"
              />
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="text-muted hover:text-white"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </Dialog.Close>
            </div>
            <nav className="mt-2 max-h-[360px] overflow-y-auto" aria-label="Search results">
              {filteredDestinations.length > 0 ? (
                filteredDestinations.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Dialog.Close asChild key={item.to}>
                      <Link
                        to={item.to}
                        className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-muted transition hover:bg-white/5 hover:text-white"
                      >
                        <Icon className="h-4 w-4 text-violet-400" aria-hidden="true" />
                        {item.label}
                      </Link>
                    </Dialog.Close>
                  );
                })
              ) : (
                <p className="px-3 py-6 text-center text-sm text-muted">No destinations found.</p>
              )}
            </nav>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="ml-auto flex items-center gap-2">
        <ConnectionStatus />
        <DropdownMenu.Root open={notificationsOpen} onOpenChange={setNotificationsOpen}>
          <DropdownMenu.Trigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Notifications"
              className="relative h-11 w-11"
            >
              <Bell className="h-[18px] w-[18px]" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-400" />
            </Button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 w-72 rounded-xl border border-border bg-[#111429] p-3 shadow-2xl"
            >
              <DropdownMenu.Label className="text-sm font-semibold">
                Notifications
              </DropdownMenu.Label>
              <p className="mt-3 rounded-lg border border-border/70 px-3 py-5 text-center text-sm text-muted">
                You&apos;re all caught up.
              </p>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className={cn(
                "flex items-center gap-2 rounded-lg p-1.5 text-left text-sm hover:bg-white/5",
              )}
              aria-label="Open profile menu"
            >
              <Avatar.Root className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border border-violet-400/30 bg-violet-600/30">
                <Avatar.Fallback className="text-xs font-bold text-white">
                  {profileFixture.initials}
                </Avatar.Fallback>
              </Avatar.Root>
              <span className="hidden text-sm font-semibold xl:block">{profileFixture.name}</span>
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content
              align="end"
              sideOffset={8}
              className="z-50 min-w-48 rounded-xl border border-border bg-[#111429] p-1.5 shadow-2xl"
            >
              <DropdownMenu.Item asChild>
                <Link
                  to="/settings"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-white/5 hover:text-white"
                >
                  <Settings className="h-4 w-4" aria-hidden="true" /> Settings
                </Link>
              </DropdownMenu.Item>
              <DropdownMenu.Item asChild>
                <span className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted">
                  <User className="h-4 w-4" aria-hidden="true" /> Profile unavailable
                </span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </header>
  );
}
