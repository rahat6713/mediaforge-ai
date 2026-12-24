import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "icon";
}

export function Button({
  className,
  variant = "secondary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border font-semibold transition",
        "disabled:pointer-events-none disabled:opacity-50",
        variant === "primary" &&
          "border-violet-400/30 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-[var(--shadow-glow-violet)] hover:brightness-110",
        variant === "secondary" &&
          "border-border bg-interactive text-foreground hover:border-violet-400/50 hover:bg-[#20243a]",
        variant === "ghost" &&
          "border-transparent bg-transparent text-muted hover:bg-white/5 hover:text-foreground",
        size === "sm" && "h-9 px-3 text-sm",
        size === "md" && "h-11 px-4 text-sm",
        size === "icon" && "h-10 w-10 p-0",
        className,
      )}
      {...props}
    />
  );
}
