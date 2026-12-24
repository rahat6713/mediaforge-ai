import { ArrowRight, Box, Image, Video, Waves } from "lucide-react";
import { Link } from "react-router-dom";

const cards = [
  {
    title: "Video",
    description: "Generate or edit videos",
    to: "/video",
    icon: Video,
    accent: "violet",
    surface: "from-violet-600/18 via-violet-500/5 to-transparent",
  },
  {
    title: "Image",
    description: "Create stunning visuals",
    to: "/image",
    icon: Image,
    accent: "blue",
    surface: "from-blue-600/18 via-cyan-500/5 to-transparent",
  },
  {
    title: "Audio",
    description: "Generate voice and audio",
    to: "/audio",
    icon: Waves,
    accent: "cyan",
    surface: "from-cyan-600/18 via-blue-500/5 to-transparent",
  },
  {
    title: "Animate",
    description: "Bring ideas to life",
    to: "/animation",
    icon: Box,
    accent: "pink",
    surface: "from-pink-600/18 via-violet-500/5 to-transparent",
  },
] as const;

export function QuickCreate() {
  return (
    <section className="mt-4 sm:mt-5" aria-labelledby="quick-create-heading">
      <h2 id="quick-create-heading" className="mb-3 text-lg font-bold">
        Quick Create
      </h2>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const accent =
            card.accent === "violet"
              ? "from-violet-500/30 to-fuchsia-500/5 text-violet-300"
              : card.accent === "blue"
                ? "from-blue-500/25 to-cyan-500/5 text-blue-300"
                : card.accent === "cyan"
                  ? "from-cyan-500/25 to-blue-500/5 text-cyan-300"
                  : "from-pink-500/25 to-violet-500/5 text-pink-300";
          return (
            <Link
              key={card.title}
              to={card.to}
              className={`group flex min-h-[82px] min-w-0 items-center rounded-xl border border-border/90 bg-gradient-to-br ${card.surface} px-2.5 py-3 transition hover:-translate-y-0.5 hover:border-violet-400/45 hover:shadow-[0_12px_30px_rgba(0,0,0,.18)] sm:px-4`}
            >
              <span
                className={`mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-br ${accent} sm:mr-3 sm:h-11 sm:w-11`}
              >
                <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 pr-1">
                <span className="block text-sm font-bold text-foreground">{card.title}</span>
                <span className="mt-1 block text-[11px] leading-4 text-muted sm:text-xs">
                  {card.description}
                </span>
              </span>
              <ArrowRight
                className="hidden h-4 w-4 shrink-0 text-muted transition group-hover:translate-x-1 group-hover:text-white sm:block"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
