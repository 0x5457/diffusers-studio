import { Check, CircleStop, Database, HardDrive, MemoryStick } from "lucide-react";
import type { ModelSpec } from "../../engine/catalog";
import type { LoadSnapshot } from "../../engine/progress";
import { cn } from "../../lib/cn";
import { formatEta, formatBytes } from "../../lib/format";
import { ProgressBar, Spinner } from "../ui/primitives";

const RING_RADIUS = 25;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function LoadProgressView({
  snapshot,
  model,
  onCancel,
  className,
}: {
  snapshot: LoadSnapshot | null;
  model?: ModelSpec;
  onCancel?: () => void;
  className?: string;
}) {
  const fraction = snapshot?.fraction ?? null;
  const pct = fraction !== null ? Math.round(fraction * 100) : null;
  const parts = snapshot?.parts ?? [];
  const eta = formatEta(snapshot?.etaSeconds);
  const hasGpuCounters = snapshot?.gpuLiveBytes != null || snapshot?.gpuPeakBytes != null;

  return (
    <div className={cn("w-full max-w-2xl rounded-3xl border border-white/[0.09] bg-ink-900/90 p-5 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] backdrop-blur-2xl animate-rise sm:p-7", className)}>
      <div className="flex items-start gap-4 sm:gap-5">
        <div className="relative flex size-16 shrink-0 items-center justify-center sm:size-18">
          <svg viewBox="0 0 60 60" className="size-full -rotate-90" aria-hidden="true">
            <defs>
              <linearGradient id="load-ring-gradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: "var(--accent-from)" }} />
                <stop offset="1" style={{ stopColor: "var(--accent-to)" }} />
              </linearGradient>
            </defs>
            <circle cx="30" cy="30" r={RING_RADIUS} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4.5" />
            <circle
              cx="30"
              cy="30"
              r={RING_RADIUS}
              fill="none"
              stroke="url(#load-ring-gradient)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * (1 - Math.max(0.04, fraction ?? 0.22))}
              className={cn("transition-[stroke-dashoffset] duration-500 ease-out", fraction === null && "animate-spin-slower")}
              style={fraction === null ? { strokeDasharray: `${RING_CIRCUMFERENCE * 0.28} ${RING_CIRCUMFERENCE}` } : undefined}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            {pct !== null ? <span className="font-mono text-[15px] font-semibold tabular-nums text-white">{pct}%</span> : <Spinner className="size-5 text-mist-200" />}
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist-500">
            <span className="relative flex size-1.5"><span className="absolute inline-flex size-full animate-ping-slow rounded-full bg-[var(--accent-from)]" /><span className="relative inline-flex size-1.5 rounded-full bg-[var(--accent-from)]" /></span>
            Loading model
          </div>
          <h3 className="mt-1.5 truncate font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">{model?.name ?? "Preparing weights"}</h3>
          <p className="mt-1 text-[13px] text-mist-300">
            {snapshot?.message ?? "Preparing checkpoint…"}
            {snapshot?.detail ? <span className="text-mist-500"> · {snapshot.detail}</span> : null}
          </p>

          <div className="mt-4">
            <ProgressBar value={fraction} />
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-mist-400">
              {snapshot && snapshot.loadedBytes > 0 && (
                <span className="font-mono text-[11px] tabular-nums text-mist-300">
                  {formatBytes(snapshot.loadedBytes)}
                  {snapshot.totalBytes ? ` / ${formatBytes(snapshot.totalBytes)}` : ""}
                </span>
              )}
              {snapshot && snapshot.rate > 0 && <span>{formatBytes(snapshot.rate)}/s</span>}
              {eta && <span>{eta}</span>}
              {hasGpuCounters && (
                <span className="inline-flex items-center gap-1.5">
                  <MemoryStick className="size-3.5 text-mist-500" />
                  GPU{" "}
                  {snapshot?.gpuLiveBytes != null && <span className="font-mono text-[11px]">{formatBytes(snapshot.gpuLiveBytes)}</span>}
                  {snapshot?.gpuPeakBytes != null && <span className="text-mist-500">(peak {formatBytes(snapshot.gpuPeakBytes)})</span>}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {parts.length > 0 && (
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {parts.map((part) => {
            const partFraction = part.total ? Math.min(1, part.loaded / Math.max(1, part.total)) : part.done ? 1 : null;
            const active = snapshot?.activeComponent === part.key && !part.done;
            return (
              <div key={part.key} className={cn("rounded-xl border px-3 py-2.5 transition-colors", part.done ? "border-emerald-400/15 bg-emerald-400/[0.04]" : active ? "border-[color-mix(in_srgb,var(--accent-from)_35%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_7%,transparent)]" : "border-white/[0.06] bg-white/[0.02]")}>
                <div className="flex items-center gap-2">
                  {part.done ? (
                    <span className="flex size-4 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300"><Check className="size-2.5" strokeWidth={3} /></span>
                  ) : active ? (
                    <Spinner className="size-3.5 text-[color-mix(in_srgb,var(--accent-from)_65%,white)]" />
                  ) : (
                    <span className="size-1.5 rounded-full bg-mist-600" />
                  )}
                  <span className="flex-1 truncate text-[12.5px] font-medium text-mist-100">{part.label}</span>
                  {part.fromCache && part.loaded > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-mist-400" title="Served from the browser cache">
                      <Database className="size-2.5" /> cache
                    </span>
                  )}
                  <span className="font-mono text-[10.5px] tabular-nums text-mist-400">
                    {part.done
                      ? part.total
                        ? formatBytes(part.total)
                        : "ready"
                      : part.total
                        ? `${formatBytes(part.loaded)} / ${formatBytes(part.total)}`
                        : typeof part.processed === "number"
                          ? `${part.processed.toLocaleString("en-US")} tensors`
                          : "…"}
                  </span>
                </div>
                {!part.done && partFraction !== null && <ProgressBar value={partFraction} className="mt-2 h-1" />}
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.06] pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-mist-500">
          <HardDrive className="mt-0.5 size-3.5 shrink-0" />
          {model ? `${model.sizeLabel} on the first run — weights are cached by the browser and reused next time. ` : ""}
          Keep this tab open while weights stream from huggingface.co.
        </p>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-mist-200 transition hover:border-rose-400/35 hover:bg-rose-500/10 hover:text-rose-100"
          >
            <CircleStop className="size-4" /> Cancel loading
          </button>
        )}
      </div>
    </div>
  );
}
