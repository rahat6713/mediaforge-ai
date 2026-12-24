import { lazy, Suspense } from "react";
import { AudioLines, Captions, Image, Sparkles } from "lucide-react";
import astronautAsset from "../../../assets/astronaut.webp";
import dubaiAsset from "../../../assets/dubai-skyline.webp";
import mountainAsset from "../../../assets/mountain.webp";

const VideoPreview = lazy(() =>
  import("./VideoPreview").then(({ VideoPreview: Preview }) => ({ default: Preview })),
);

const waveform = [9, 16, 26, 12, 30, 22, 34, 15, 28, 20, 32, 18, 24, 11, 27, 17, 31, 14, 22, 9];

export function MediaShowcase() {
  return (
    <section
      className="media-showcase relative isolate mx-auto h-[344px] w-full max-w-[1060px] overflow-visible sm:h-[344px]"
      aria-label="Multimedia showcase"
    >
      <div className="showcase-atmosphere pointer-events-none absolute inset-0" aria-hidden="true">
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 1200 460"
          preserveAspectRatio="none"
          focusable="false"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="violet-trail" x1="0" x2="1">
              <stop offset="0" stopColor="#8b5cf6" stopOpacity="0" />
              <stop offset=".48" stopColor="#a78bfa" stopOpacity=".5" />
              <stop offset="1" stopColor="#8b5cf6" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="cyan-trail" x1="0" x2="1">
              <stop offset="0" stopColor="#22d3ee" stopOpacity="0" />
              <stop offset=".52" stopColor="#67e8f9" stopOpacity=".38" />
              <stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-30 260 C180 180 250 360 470 278 S820 170 1230 245"
            fill="none"
            stroke="url(#violet-trail)"
            strokeWidth="2"
          />
          <path
            d="M-30 300 C190 360 310 205 525 270 S900 355 1230 215"
            fill="none"
            stroke="url(#cyan-trail)"
            strokeWidth="1.5"
          />
          <path
            d="M-30 150 C205 205 290 100 490 170 S880 230 1230 130"
            fill="none"
            stroke="url(#violet-trail)"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="showcase-side-card showcase-side-card--mountain pointer-events-none absolute left-[1%] top-[210px] z-20 h-[108px] w-[47%] -rotate-[2deg] overflow-hidden rounded-2xl border border-cyan-300/70 bg-[#10172a] shadow-[0_0_24px_rgba(34,211,238,.22)] sm:left-[6%] sm:top-[40px] sm:h-[clamp(124px,14vw,164px)] sm:w-[25%] sm:-rotate-[3deg]">
        <img
          src={mountainAsset}
          alt="Mountain peaks above a cloudy valley at sunset"
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-[center_45%]"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-blue-950/55 via-transparent to-violet-400/20" />
        <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg border border-cyan-300/25 bg-[#101428]/85 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-md sm:left-2.5 sm:top-2.5 sm:text-[11px]">
          <Image className="h-3 w-3 text-cyan-300" aria-hidden="true" />
          Image
        </div>
      </div>

      <div className="showcase-side-card showcase-side-card--astronaut pointer-events-none absolute right-[1%] top-[210px] z-20 h-[108px] w-[47%] rotate-[2deg] overflow-hidden rounded-2xl border border-violet-400/70 bg-[#17132e] shadow-[0_0_25px_rgba(168,85,247,.3)] sm:right-[6%] sm:top-[40px] sm:h-[clamp(124px,14vw,164px)] sm:w-[25%] sm:rotate-[3deg]">
        <img
          src={astronautAsset}
          alt="Astronaut floating against a purple cosmic background"
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-[center_35%] sm:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-violet-600/25 via-transparent to-cyan-400/10" />
        <div className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg border border-violet-300/25 bg-[#17132e]/85 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-md sm:right-2.5 sm:top-2.5 sm:text-[11px]">
          <Sparkles className="h-3 w-3 text-violet-300" aria-hidden="true" />
          Animation
        </div>
      </div>

      <Suspense
        fallback={
          <div
            role="img"
            aria-label="Dubai skyline video poster"
            className="video-preview absolute left-1/2 top-1 z-30 aspect-video w-[88%] -translate-x-1/2 overflow-hidden rounded-2xl border border-violet-300/70 bg-[#13162b] shadow-[0_0_26px_rgba(139,92,246,.32),0_0_64px_rgba(59,130,246,.16)] sm:top-2 sm:w-[min(46%,520px)]"
          >
            <img
              src={dubaiAsset}
              alt="Dubai skyline and Burj Khalifa at sunset"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>
        }
      >
        <VideoPreview />
      </Suspense>

      <div className="showcase-info-card showcase-info-card--audio pointer-events-none absolute bottom-1 left-[5%] z-20 hidden h-[68px] w-[24%] -rotate-[1deg] rounded-2xl border border-cyan-400/50 bg-[#12182b]/95 px-2.5 py-2 shadow-[0_0_20px_rgba(34,211,238,.16)] backdrop-blur-lg sm:block sm:px-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <AudioLines className="h-4 w-4 text-cyan-300" aria-hidden="true" />
          Audio
        </div>
        <div className="mt-1 flex h-7 items-end gap-[2px]" aria-hidden="true">
          {waveform.map((height, index) => (
            <span
              key={index}
              className="w-[3px] rounded-full bg-gradient-to-t from-violet-500 to-cyan-300 sm:w-[4px]"
              style={{ height }}
            />
          ))}
        </div>
      </div>

      <div className="showcase-info-card showcase-info-card--subtitles pointer-events-none absolute bottom-1 right-[5%] z-20 hidden h-[68px] w-[25%] rotate-[1deg] rounded-2xl border border-violet-400/60 bg-[#15182e]/95 px-2.5 py-2 shadow-[0_0_22px_rgba(168,85,247,.2)] backdrop-blur-lg sm:block sm:px-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Captions className="h-4 w-4 text-violet-300" aria-hidden="true" />
          Subtitles
        </div>
        <p className="mt-1 truncate border-l-2 border-cyan-300 pl-2 text-[11px] leading-4 text-[#D8DCF0]">
          A cinematic view of Dubai at sunset.
        </p>
      </div>
    </section>
  );
}
