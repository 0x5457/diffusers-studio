import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "../../lib/cn";
import { clamp, formatClock } from "../../lib/format";
import { useObjectUrl } from "../../lib/hooks";
import { AudioArtwork, WaveformBars } from "./WaveformBars";

export interface AudioPlayerProps {
  blob: Blob;
  peaks: number[];
  duration: number;
  sampleRate?: number;
  channels?: number;
  variant?: "full" | "compact";
  className?: string;
}

export function AudioPlayer({ blob, peaks, duration, sampleRate, channels, variant = "full", className }: AudioPlayerProps) {
  const url = useObjectUrl(blob);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const total = duration > 0 ? duration : 0;

  useEffect(() => {
    setPlaying(false);
    setCurrent(0);
  }, [blob]);

  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setPlaying(false));
    else audio.pause();
  };

  const seekTo = (fraction: number) => {
    const audio = audioRef.current;
    const clamped = clamp(fraction, 0, 1);
    if (audio && total > 0) audio.currentTime = clamped * total;
    setCurrent(clamped * total);
  };

  const onPointerSeek = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    seekTo((event.clientX - rect.left) / Math.max(1, rect.width));
  };

  const onKeySeek = (event: KeyboardEvent<HTMLDivElement>) => {
    if (total <= 0) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      seekTo((current + 5) / total);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      seekTo((current - 5) / total);
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      toggle();
    }
  };

  const progress = total > 0 ? Math.min(1, current / total) : 0;
  const srLabel = sampleRate ? `${(sampleRate / 1000).toFixed(sampleRate % 1000 === 0 ? 0 : 1)} kHz` : "";
  const chLabel = channels === 2 ? "stereo" : channels === 1 ? "mono" : "";

  const audio = (
    <audio
      ref={audioRef}
      src={url ?? undefined}
      preload="metadata"
      onPlay={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
      onEnded={(e) => {
        e.currentTarget.currentTime = 0;
        setPlaying(false);
        setCurrent(0);
      }}
      className="hidden"
    />
  );

  const seekProps = {
    role: "slider" as const,
    tabIndex: 0,
    "aria-label": "Seek audio",
    "aria-valuemin": 0,
    "aria-valuemax": Math.round(total),
    "aria-valuenow": Math.round(current),
    onPointerDown: onPointerSeek,
    onKeyDown: onKeySeek,
  };

  if (variant === "compact") {
    return (
      <div className={cn("flex w-full items-center gap-3", className)}>
        {audio}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-fg text-[#0a0b0d] transition hover:bg-[#e6e7e9] active:scale-95"
        >
          {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 translate-x-[1px] fill-current" />}
        </button>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div {...seekProps} className="h-9 cursor-pointer touch-none select-none outline-none">
            <WaveformBars peaks={peaks} progress={progress} />
          </div>
          <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums text-fg-4">
            <span>{formatClock(current)}</span>
            <span>{formatClock(total)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex w-full flex-col items-center gap-5 sm:flex-row sm:gap-6", className)}>
      {audio}
      <AudioArtwork playing={playing} />
      <div className="w-full min-w-0 flex-1 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="overline">Generated track</div>
            <div className="mt-1.5 font-mono text-[15px] font-medium tracking-[-0.02em] text-fg">
              {formatClock(total)} <span className="text-fg-5">·</span>{" "}
              <span className="text-[12px] font-normal text-fg-3">{[srLabel, chLabel].filter(Boolean).join(" ")}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-fg text-[#0a0b0d] shadow-[0_1px_0_rgba(255,255,255,0.35)_inset] transition hover:bg-[#e6e7e9] active:scale-95"
          >
            {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-[1.5px] fill-current" />}
          </button>
        </div>
        <div {...seekProps} className="h-20 cursor-pointer touch-none select-none outline-none">
          <WaveformBars peaks={peaks} progress={progress} />
        </div>
        <div className="flex items-center justify-between font-mono text-[10.5px] tabular-nums text-fg-4">
          <span>{formatClock(current)}</span>
          <span className="hidden text-fg-5 sm:inline">click waveform to seek</span>
          <span>{formatClock(total)}</span>
        </div>
      </div>
    </div>
  );
}
