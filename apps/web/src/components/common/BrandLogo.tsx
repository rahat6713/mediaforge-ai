interface BrandLogoProps {
  collapsed?: boolean;
}

export function BrandLogo({ collapsed = false }: BrandLogoProps) {
  return (
    <a
      href="/dashboard"
      className="flex items-center gap-2.5 text-foreground no-underline"
      aria-label="MediaForge AI dashboard"
    >
      <svg aria-hidden="true" viewBox="0 0 40 40" className="h-9 w-9 shrink-0" fill="none">
        <defs>
          <linearGradient id="mediaforge-logo" x1="4" y1="5" x2="35" y2="35">
            <stop stopColor="#22D3EE" />
            <stop offset="0.48" stopColor="#6366F1" />
            <stop offset="1" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        <path
          d="M6 7.5 20.5 3 35 10.5 29 15.5 19.5 11 12.5 14.5 29.5 25 24 34.5 7.5 25 12.5 20 5.5 16Z"
          fill="url(#mediaforge-logo)"
          stroke="#C4B5FD"
          strokeOpacity=".7"
        />
        <path d="m17 14 11 6-11 7Z" fill="#F8FAFC" />
      </svg>
      {!collapsed && (
        <span className="whitespace-nowrap text-[19px] font-bold tracking-tight">
          MediaForge <span className="text-purple">AI</span>
        </span>
      )}
    </a>
  );
}
