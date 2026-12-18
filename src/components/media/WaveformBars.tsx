import { memo } from "react";
import { cn } from "../../lib/cn";

export interface WaveformBarsProps {
  peaks: number[];
  /** 0..1 — bars before this point are painted with the accent colour. */
  progress?: number;
  className?: string;
  /** Static waveform (no progress colouring). */
  muted?: boolean;
}

/** Minimal equaliser cover art for audio results. */
export function AudioArtwork({ playing = false, className, compact = false }: { playing?: boolean; className?: string; compact?: boolean }) {
  const bars = [0.4, 0.75, 0.55, 1, 0.7, 0.9, 0.45];
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-lg border border-line bg-surface", compact ? "size-12" : "size-28 sm:size-32", className)}>
      <div className="absolute inset-0 opacity-25" style={{ background: "radial-gradient(120% 100% at 15% 0%, var(--accent), transparent 62%)" }} />
      <div className="dot-grid-fine absolute inset-0 opacity-50" />
      <div className="absolute inset-0 flex items-center justify-center gap-[3px]" aria-hidden="true">
        {bars.map((h, i) => (
          <span
            key={i}
            className="w-[3px] origin-center rounded-full bg-[var(--accent)]"
            style={{
              height: compact ? `${Math.max(8, h * 24)}px` : `${Math.max(12, h * 58)}px`,
              animation: playing ? `eq 1.1s ease-in-out ${i * 0.12}s infinite` : undefined,
              transform: playing ? undefined : `scaleY(${0.5 + h * 0.3})`,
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
        const height = Math.max(8, Math.round(Math.pow(peak, 0.85) * 100));
        const played = !muted && progress !== undefined && index / count <= progress;
        return (
          <span key={index} className="flex h-full min-w-0 flex-1 items-center">
            <span
              className={cn("w-full rounded-[1px] transition-colors duration-150", played ? "bg-[var(--accent)]" : "bg-white/[0.16]")}
              style={{ height: `${height}%` }}
            />
          </span>
        );
      })}
    </div>
  );
});
