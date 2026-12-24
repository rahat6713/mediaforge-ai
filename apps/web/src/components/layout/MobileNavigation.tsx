import * as Dialog from "@radix-ui/react-dialog";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Button } from "../ui/Button";
import { Sidebar } from "./Sidebar";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Open navigation">
          <Menu className="h-5 w-5" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed inset-y-0 left-0 z-50 w-[280px] shadow-2xl"
          aria-describedby={undefined}
        >
          <Dialog.Title className="sr-only">MediaForge navigation</Dialog.Title>
          <Dialog.Close asChild>
            <button
              type="button"
              className="absolute right-2 top-3 z-10 grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          </Dialog.Close>
          <Sidebar mobile onNavigate={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
