import { useEffect, useRef, useState } from "react";
import { Film, Maximize, Pause, Play, RotateCcw } from "lucide-react";
import videoAsset from "../../../assets/dubai-skyline.mp4";
import posterAsset from "../../../assets/dubai-skyline.webp";

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--";
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

export function VideoPreview() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playbackError, setPlaybackError] = useState("");

  useEffect(() => {
    function syncFullscreen() {
      setIsFullscreen(document.fullscreenElement === playerRef.current);
    }

    function exitFullscreenOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && document.fullscreenElement === playerRef.current) {
        void document.exitFullscreen().catch(() => {
          setPlaybackError("Fullscreen could not be closed in this browser.");
        });
      }
    }

    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("keydown", exitFullscreenOnEscape);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreen);
      document.removeEventListener("keydown", exitFullscreenOnEscape);
    };
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    setPlaybackError("");
    if (video.paused || video.ended) {
      if (video.ended) video.currentTime = 0;
      setHasEnded(false);
      void video.play().catch(() => {
        setIsPlaying(false);
        setPlaybackError("Video playback could not start in this browser.");
      });
      return;
    }

    video.pause();
  }

  function seekTo(value: number) {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    video.currentTime = value;
    setCurrentTime(video.currentTime);
  }

  async function toggleFullscreen() {
    const player = playerRef.current;
    if (!player) return;

    try {
      if (document.fullscreenElement === player) {
        await document.exitFullscreen();
      } else if (player.requestFullscreen) {
        await player.requestFullscreen();
      } else {
        setPlaybackError("Fullscreen is not supported in this browser.");
      }
    } catch {
      setPlaybackError("Fullscreen could not be changed in this browser.");
    }
  }

  const playLabel = hasEnded ? "Replay Dubai skyline video" : "Play Dubai skyline video";

  return (
    <div className="video-preview-position group/video absolute left-1/2 top-1 z-30 aspect-video w-[88%] -translate-x-1/2 overflow-hidden rounded-2xl border border-violet-300/70 bg-[#13162b] shadow-[0_0_26px_rgba(139,92,246,.32),0_0_64px_rgba(59,130,246,.16)] sm:top-2 sm:w-[min(46%,520px)]">
      <div
        ref={playerRef}
        className="video-preview video-preview__player group/video absolute inset-0 overflow-hidden rounded-[inherit] bg-[#13162b]"
      >
        <video
          ref={videoRef}
          src={videoAsset}
          poster={posterAsset}
          preload="none"
          playsInline
          muted
          aria-label="Silent 10-second cinematic video of Dubai skyline at sunset"
          aria-describedby="dubai-video-description"
          className="absolute inset-0 h-full w-full bg-[#13162b] object-cover"
          onLoadedMetadata={(event) => {
            const video = event.currentTarget;
            setDuration(Number.isFinite(video.duration) ? video.duration : 0);
            setCurrentTime(video.currentTime);
          }}
          onPlay={() => {
            setIsPlaying(true);
            setHasEnded(false);
            setPlaybackError("");
          }}
          onPause={() => setIsPlaying(false)}
          onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          onEnded={(event) => {
            setIsPlaying(false);
            setHasEnded(true);
            setCurrentTime(event.currentTarget.currentTime);
          }}
          onError={() => {
            setIsPlaying(false);
            setPlaybackError(
              "This video could not be played. The poster image is still available.",
            );
          }}
        />
        <p id="dubai-video-description" className="sr-only">
          Owner-supplied silent local demonstration video, 1280 by 720 pixels. No AI generation is
          performed.
        </p>
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090b1d]/80 via-transparent to-violet-500/10"
          aria-hidden="true"
        />

        <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#111428]/80 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md sm:left-3 sm:top-3">
          <Film className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
          Video
        </div>

        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? "Pause Dubai skyline video" : playLabel}
          className={`absolute left-1/2 top-1/2 z-10 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/45 bg-white/20 text-white shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-white/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:h-16 sm:w-16 ${
            isPlaying
              ? "opacity-0 group-hover/video:opacity-100 group-focus-within/video:opacity-100"
              : "opacity-100"
          }`}
        >
          {isPlaying ? (
            <Pause className="h-6 w-6 fill-current" aria-hidden="true" />
          ) : hasEnded ? (
            <RotateCcw className="h-6 w-6" aria-hidden="true" />
          ) : (
            <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
          )}
        </button>

        <div className="video-preview__controls pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#090b1d]/95 via-[#090b1d]/70 to-transparent px-2.5 pb-2.5 pt-8 sm:px-3 sm:pb-3">
          <div className="pointer-events-auto flex items-center gap-2 text-[10px] font-medium text-white sm:gap-2.5 sm:text-[11px]">
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={
                isPlaying
                  ? "Pause Dubai video controls"
                  : hasEnded
                    ? "Replay Dubai video"
                    : "Play Dubai video controls"
              }
              className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-white/90 transition hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : hasEnded ? (
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
              )}
            </button>
            <span className="min-w-[30px] tabular-nums" aria-label="Elapsed time">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 1}
              step={0.1}
              value={duration > 0 ? Math.min(currentTime, duration) : 0}
              disabled={duration <= 0}
              onChange={(event) => seekTo(Number(event.currentTarget.value))}
              aria-label="Seek Dubai skyline video"
              aria-valuetext={`${formatTime(currentTime)} of ${
                duration > 0 ? formatTime(duration) : "duration unavailable"
              }`}
              className="video-preview__seek min-w-0 flex-1"
              style={{
                background: `linear-gradient(90deg, #22d3ee 0%, #a855f7 ${
                  duration > 0 ? (currentTime / duration) * 100 : 0
                }%, rgba(255,255,255,.3) ${
                  duration > 0 ? (currentTime / duration) * 100 : 0
                }%, rgba(255,255,255,.3) 100%)`,
              }}
            />
            <span className="min-w-[30px] text-right tabular-nums" aria-label="Video duration">
              {duration > 0 ? formatTime(duration) : "--:--"}
            </span>
            <span className="rounded border border-white/30 bg-white/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-white">
              HD
            </span>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-white/90 transition hover:bg-white/15 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
            >
              <Maximize className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {playbackError && (
          <p
            role="status"
            aria-live="polite"
            className="absolute inset-x-2 bottom-14 z-20 rounded-lg border border-rose-300/35 bg-[#160d1a]/95 px-3 py-2 text-center text-xs text-rose-100 sm:inset-x-5"
          >
            {playbackError}
          </p>
        )}
      </div>
    </div>
  );
}
