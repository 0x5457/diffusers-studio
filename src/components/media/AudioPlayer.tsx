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
    if (audio.paused) {
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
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

  const audio = <audio ref={audioRef} src={url ?? undefined} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)} onEnded={(e) => { e.currentTarget.currentTime = 0; setPlaying(false); setCurrent(0); }} className="hidden" />;

  if (variant === "compact") {
    return (
      <div className={cn("flex w-full items-center gap-3", className)}>
        {audio}
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause" : "Play"}
          className="flex size-11 shrink-0 items-center justify-center rounded-full accent-bg text-white shadow-[0_10px_24px_-10px_var(--accent-from)] transition hover:brightness-110 active:scale-95"
          style={{ color: "var(--accent-fg, #fff)" }}
        >
          {playing ? <Pause className="size-4.5 fill-current" /> : <Play className="size-4.5 translate-x-[1px] fill-current" />}
        </button>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek audio"
            aria-valuemin={0}
            aria-valuemax={Math.round(total)}
            aria-valuenow={Math.round(current)}
            onPointerDown={onPointerSeek}
            onKeyDown={onKeySeek}
            className="h-10 cursor-pointer touch-none select-none outline-none"
          >
            <WaveformBars peaks={peaks} progress={progress} />
          </div>
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-mist-500">
            <span>{formatClock(current)}</span>
            <span>{formatClock(total)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex w-full flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6", className)}>
      {audio}
      <div className="relative">
        <AudioArtwork playing={playing} />
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-center">
          <span className="rounded-full bg-black/35 px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/85 backdrop-blur-md">48 kHz · stereo</span>
        </div>
      </div>
      <div className="w-full min-w-0 flex-1 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">Generated track</div>
            <div className="mt-0.5 font-display text-lg font-semibold tracking-tight text-white">
              {formatClock(total)} <span className="text-mist-400">·</span> <span className="text-sm font-medium text-mist-300">{[srLabel, chLabel].filter(Boolean).join(" ")}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? "Pause" : "Play"}
            className="flex size-12 shrink-0 items-center justify-center rounded-full accent-bg shadow-[0_12px_28px_-10px_var(--accent-from)] transition hover:brightness-110 active:scale-95"
            style={{ color: "var(--accent-fg, #fff)" }}
          >
            {playing ? <Pause className="size-5 fill-current" /> : <Play className="size-5 translate-x-[1.5px] fill-current" />}
          </button>
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label="Seek audio"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(current)}
          onPointerDown={onPointerSeek}
          onKeyDown={onKeySeek}
          className="group h-24 cursor-pointer touch-none select-none rounded-xl outline-none transition-opacity hover:opacity-95"
        >
          <WaveformBars peaks={peaks} progress={progress} />
        </div>
        <div className="flex items-center justify-between font-mono text-[11.5px] tabular-nums text-mist-400">
          <span>{formatClock(current)}</span>
          <span className="text-mist-600">Click the waveform to seek</span>
          <span>{formatClock(total)}</span>
        </div>
      </div>
    </div>
  );
}
