import { memo } from "react";
import { cn } from "../../lib/cn";

export interface WaveformBarsProps {
  peaks: number[];
  /** 0..1 — bars before this point are painted with the accent gradient. */
  progress?: number;
  className?: string;
  /** Static waveform (no progress colouring). */
  muted?: boolean;
}

/** Decorative equaliser album art used on audio cards and the player. */
export function AudioArtwork({ playing = false, className, compact = false }: { playing?: boolean; className?: string; compact?: boolean }) {
  const bars = [0.45, 0.8, 0.6, 1, 0.7, 0.9, 0.5];
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-2xl accent-bg", compact ? "size-14" : "size-28 sm:size-36 sm:rounded-3xl", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.45),transparent_55%)] mix-blend-soft-light" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_85%,rgba(0,0,0,0.45),transparent_60%)]" />
      <div className="absolute -right-4 -top-4 size-20 rounded-full border border-white/25 opacity-60" />
      <div className="absolute -right-1 -top-1 size-12 rounded-full border border-white/20 opacity-50" />
      <div className="absolute inset-0 flex items-center justify-center gap-[3px] px-3" aria-hidden="true">
        {bars.map((h, i) => (
          <span
            key={i}
            className="w-[3px] origin-center rounded-full bg-white/90 shadow-[0_0_10px_rgba(255,255,255,0.35)]"
            style={{
              height: compact ? `${Math.max(8, h * 30)}px` : `${Math.max(12, h * 64)}px`,
              animation: playing ? `eq 1.1s ease-in-out ${i * 0.12}s infinite` : undefined,
              transform: playing ? undefined : `scaleY(${0.55 + h * 0.3})`,
            }}
          />
        ))}
      </div>
    </div>
  );
}

export const WaveformBars = memo(function WaveformBars({ peaks, progress, className, muted = false }: WaveformBarsProps) {
  const count = peaks.length || 1;
  return (
    <div className={cn("flex h-full w-full items-center gap-[2px]", className)} aria-hidden="true">
      {peaks.map((peak, index) => {
        const height = Math.max(7, Math.round(Math.pow(peak, 0.85) * 100));
        const played = !muted && progress !== undefined && index / count <= progress;
        return (
          <span key={index} className="flex h-full min-w-0 flex-1 items-center">
            <span
              className={cn("w-full rounded-full transition-colors duration-150", played ? "accent-bg" : muted ? "bg-white/[0.16]" : "bg-white/[0.16]")}
              style={{ height: `${height}%` }}
            />
          </span>
        );
      })}
    </div>
  );
});
