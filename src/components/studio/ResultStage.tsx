import { useEffect, useState, type ReactNode } from "react";
import { Check, Clock, Columns2, Copy, Dices, Download, Expand, Maximize2, Play, WandSparkles } from "lucide-react";
import type { MediaAudioOutput, MediaImageOutput, MediaVideoOutput } from "../../engine/types";
import type { GenerationRecord } from "../../engine/types";
import { cn } from "../../lib/cn";
import { formatBytes, formatClock, formatElapsed } from "../../lib/format";
import { useCopyFlag, useObjectUrl, useObjectUrls } from "../../lib/hooks";
import { downloadItem, itemQuickFacts, primaryOutput } from "../../lib/item";
import { useLightboxStore } from "../../store/lightbox";
import { useStudioStore } from "../../store/studio";
import { AudioPlayer } from "../media/AudioPlayer";

const FLOAT_BTN =
  "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[11.5px] font-medium text-white backdrop-blur-md transition hover:border-white/25 hover:bg-black/70";
const FLOAT_ICON =
  "flex size-8 items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-md transition hover:border-white/25 hover:bg-black/70";

function TopOverlay({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between gap-2 sm:inset-x-4 sm:top-4">
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">{left}</div>
      {right && <div className="pointer-events-auto flex items-center gap-1.5">{right}</div>}
    </div>
  );
}

function ImageResult({ item, output }: { item: GenerationRecord; output: MediaImageOutput }) {
  const url = useObjectUrl(output.blob);
  const beforeUrl = useObjectUrl(item.input?.blob ?? null);
  const open = useLightboxStore((s) => s.open);
  const canCompare = Boolean(item.input && beforeUrl && (item.task === "upscale" || item.task === "edit"));
  const [compare, setCompare] = useState(item.task === "upscale");
  const [wipe, setWipe] = useState(50);

  useEffect(() => {
    setCompare(item.task === "upscale");
    setWipe(50);
  }, [item.id, item.task]);

  const showWipe = canCompare && compare;

  return (
    <>
      <div className="relative flex flex-1 items-center justify-center p-4 pt-14 sm:p-7 sm:pt-16">
        {showWipe ? (
          <div className="relative inline-block max-w-full select-none">
            <img src={url ?? undefined} alt={item.prompt ?? "Result"} className="block max-h-[min(60dvh,620px)] max-w-full rounded-2xl object-contain shadow-[0_30px_80px_-24px_rgba(0,0,0,0.85)]" draggable={false} />
            <div className="absolute inset-0 overflow-hidden rounded-2xl" style={{ clipPath: `inset(0 ${100 - wipe}% 0 0)` }}>
              <img src={beforeUrl ?? undefined} alt="Original" className="absolute inset-0 h-full w-full rounded-2xl object-cover" draggable={false} />
            </div>
            {wipe > 8 && <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">Before</span>}
            {wipe < 92 && <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white backdrop-blur-md">After</span>}
            <div className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white/95 shadow-[0_0_18px_rgba(0,0,0,0.65)]" style={{ left: `${wipe}%` }}>
              <span className="absolute left-1/2 top-1/2 flex size-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white text-ink-950 shadow-xl">
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m8 6-4 4 4 4M12 6l4 4-4 4" />
                </svg>
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={0.5}
              value={wipe}
              onChange={(event) => setWipe(Number(event.target.value))}
              aria-label="Drag to reveal the original picture"
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
        ) : (
          <button type="button" onClick={() => open([item], 0)} className="group relative block max-w-full cursor-zoom-in rounded-2xl outline-none" title="Open full-screen viewer">
            <img
              src={url ?? undefined}
              alt={item.prompt ?? "Generated image"}
              className="block max-h-[min(60dvh,620px)] max-w-full rounded-2xl object-contain shadow-[0_30px_80px_-24px_rgba(0,0,0,0.85)] transition-transform duration-500 group-hover:scale-[1.008] animate-fade"
            />
            <span className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 translate-y-2 items-center gap-1.5 rounded-full border border-white/10 bg-black/60 px-3 py-1.5 text-[11px] font-medium text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
              <Maximize2 className="size-3.5" /> Open viewer
            </span>
          </button>
        )}
      </div>
      <TopOverlay
        left={<span className={FLOAT_BTN}>{output.width} × {output.height} · PNG</span>}
        right={
          <>
            {canCompare && (
              <button type="button" onClick={() => setCompare((v) => !v)} aria-pressed={compare} className={cn(FLOAT_BTN, compare && "border-[color-mix(in_srgb,var(--accent-from)_55%,transparent)] bg-[rgba(var(--accent-rgb),0.28)]")}>
                <Columns2 className="size-3.5" /> Compare
              </button>
            )}
            <button type="button" onClick={() => open([item], 0)} aria-label="Open viewer" title="Open viewer" className={FLOAT_ICON}>
              <Maximize2 className="size-3.5" />
            </button>
          </>
        }
      />
    </>
  );
}

function VideoResult({ item, output }: { item: GenerationRecord; output: MediaVideoOutput }) {
  const videoUrl = useObjectUrl(output.blob);
  const posterUrl = useObjectUrl(output.poster);
  const filmUrls = useObjectUrls(output.filmstrip);
  const open = useLightboxStore((s) => s.open);

  return (
    <>
      <div className="flex flex-1 flex-col items-center justify-center gap-3.5 p-4 pt-14 sm:p-7 sm:pt-16">
        {videoUrl ? (
          <video
            key={videoUrl}
            src={videoUrl}
            poster={posterUrl ?? undefined}
            controls
            autoPlay
            loop
            muted
            playsInline
            className="max-h-[min(48dvh,500px)] w-auto max-w-full rounded-2xl border border-white/10 bg-black object-contain shadow-[0_30px_80px_-24px_rgba(0,0,0,0.9)] animate-fade"
          />
        ) : (
          <img src={posterUrl ?? undefined} alt={item.prompt ?? "Video poster"} className="max-h-[min(48dvh,500px)] w-auto max-w-full rounded-2xl border border-white/10 object-contain shadow-2xl animate-fade" />
        )}
        {!videoUrl && (
          <p className="max-w-lg rounded-xl border border-amber-400/25 bg-amber-400/[0.07] px-3 py-2 text-center text-[11.5px] leading-relaxed text-amber-100/90">
            MP4 encoding isn't available in this browser, so the poster and filmstrip were saved instead. Use desktop Chrome or Edge for H.264 playback.
          </p>
        )}
        {filmUrls.length > 1 && (
          <div className="flex w-full max-w-2xl items-center justify-center gap-1.5">
            {filmUrls.map((src, index) => {
              const second = Math.round((index * (output.frames - 1)) / Math.max(1, filmUrls.length - 1)) / output.fps;
              return (
                <div key={index} className="group relative min-w-0 flex-1 overflow-hidden rounded-lg border border-white/[0.08] bg-black/40">
                  <img src={src} alt={`Frame at ${second.toFixed(1)} s`} className="aspect-video w-full object-cover opacity-80 transition group-hover:opacity-100" />
                  <span className="absolute bottom-1 left-1.5 rounded bg-black/65 px-1 py-0.5 font-mono text-[9.5px] tabular-nums text-white/90">{second.toFixed(1)}s</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <TopOverlay
        left={<span className={FLOAT_BTN}>{output.width} × {output.height} · {output.frames} f · {output.fps} fps · MP4</span>}
        right={
          <button type="button" onClick={() => open([item], 0)} aria-label="Open viewer" title="Open viewer" className={FLOAT_ICON}>
            <Maximize2 className="size-3.5" />
          </button>
        }
      />
    </>
  );
}

function AudioResult({ item, output }: { item: GenerationRecord; output: MediaAudioOutput }) {
  const open = useLightboxStore((s) => s.open);
  return (
    <>
      <div className="flex flex-1 items-center justify-center p-4 pt-14 sm:p-8 sm:pt-16">
        <div className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-white/[0.08] bg-black/25 p-5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.8)] animate-fade sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full opacity-25 blur-3xl accent-bg" />
          <div className="relative">
            <AudioPlayer blob={output.blob} peaks={output.peaks} duration={output.duration} sampleRate={output.sampleRate} channels={output.channels} />
          </div>
        </div>
      </div>
      <TopOverlay
        left={<span className={FLOAT_BTN}>{formatClock(output.duration)} · WAV · 48 kHz stereo</span>}
        right={
          <button type="button" onClick={() => open([item], 0)} aria-label="Open viewer" title="Open viewer" className={FLOAT_ICON}>
            <Maximize2 className="size-3.5" />
          </button>
        }
      />
    </>
  );
}

const SECONDARY_BTN =
  "inline-flex items-center gap-1.5 rounded-xl border border-white/[0.09] bg-white/[0.03] px-3 py-2 text-[12.5px] font-medium text-mist-200 transition-all duration-200 hover:border-white/20 hover:bg-white/[0.07] hover:text-white active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40";

function ResultBar({ item }: { item: GenerationRecord }) {
  const output = primaryOutput(item);
  const generating = useStudioStore((s) => Boolean(s.generating));
  const generateVariation = useStudioStore((s) => s.generateVariation);
  const sendImageToTask = useStudioStore((s) => s.sendImageToTask);
  const [copied, copy] = useCopyFlag();
  const facts = itemQuickFacts(item);
  const downloadLabel =
    output.kind === "image"
      ? `PNG · ${formatBytes(output.blob.size)}`
      : output.kind === "video"
        ? output.blob
          ? `MP4 · ${formatBytes(output.blob.size)}`
          : `Poster PNG · ${formatBytes(output.poster.size)}`
        : `WAV · ${formatBytes(output.blob.size)}`;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-ink-925/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-mist-100">
            <Sparkle /> {item.modelName}
          </span>
          {facts.map((fact) => (
            <span key={fact} className="inline-flex items-center gap-2 font-mono text-[11.5px] tabular-nums text-mist-400">
              <span className="size-0.5 rounded-full bg-mist-600" />
              {fact}
            </span>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-mist-500">
          {item.seed !== null && item.seed !== undefined && (
            <button
              type="button"
              onClick={() => copy(String(item.seed))}
              title="Copy seed"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono tabular-nums text-mist-300 transition hover:bg-white/[0.06] hover:text-white"
            >
              {copied ? <Check className="size-3 text-emerald-300" /> : <Copy className="size-3" />} seed {item.seed}
            </button>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" /> {formatElapsed(item.durationMs / 1000)} to generate
          </span>
          <span className="inline-flex items-center gap-1 text-mist-600">
            <Check className="size-3 text-emerald-400/80" /> saved locally
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        <button type="button" onClick={generateVariation} disabled={generating} className={SECONDARY_BTN} title={item.task === "upscale" ? "Run again with the current settings" : "Run again with a fresh random seed"}>
          {item.task === "upscale" ? <Play className="size-3.5" /> : <Dices className="size-4" />}
          {item.task === "upscale" ? "Run again" : "Variation"}
        </button>
        {output.kind === "image" && (
          <>
            <button type="button" onClick={() => void sendImageToTask(output.blob, "edit")} disabled={generating} className={SECONDARY_BTN} title="Use this picture as a reference in Edit">
              <WandSparkles className="size-4" /> Edit
            </button>
            <button type="button" onClick={() => void sendImageToTask(output.blob, "upscale")} disabled={generating} className={SECONDARY_BTN} title="Send this picture to Upscale">
              <Expand className="size-4" /> Upscale
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => downloadItem(item)}
          className="inline-flex items-center gap-2 rounded-xl accent-bg px-3.5 py-2 text-[12.5px] font-semibold shadow-[0_12px_28px_-12px_var(--accent-from)] transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
          style={{ color: "var(--accent-fg, #fff)" }}
        >
          <Download className="size-4" /> {downloadLabel}
        </button>
      </div>
    </div>
  );
}

function Sparkle() {
  return (
    <svg viewBox="0 0 20 20" className="size-3.5 shrink-0" aria-hidden="true" style={{ color: "color-mix(in srgb, var(--accent-from) 65%, white)" }} fill="currentColor">
      <path d="M10 1.8c.7 3.6 2.8 5.7 6.4 6.4v1.6c-3.6.7-5.7 2.8-6.4 6.4H8.4C7.7 12.6 5.6 10.5 2 9.8V8.2c3.6-.7 5.7-2.8 6.4-6.4H10Z" />
    </svg>
  );
}

export function ResultStage({ item }: { item: GenerationRecord }) {
  const output = primaryOutput(item);
  return (
    <div className="flex flex-1 flex-col gap-3.5 animate-rise">
      <div className="checkerboard-faint relative flex min-h-[400px] flex-1 flex-col overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-925/70">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-[0.18] [mask-image:radial-gradient(80%_70%_at_50%_45%,black,transparent)]" />
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(55% 50% at 50% 45%, rgba(var(--accent-rgb), 0.12), transparent 72%)" }} />
        {output.kind === "image" && <ImageResult item={item} output={output} />}
        {output.kind === "video" && <VideoResult item={item} output={output} />}
        {output.kind === "audio" && <AudioResult item={item} output={output} />}
      </div>
      <ResultBar item={item} />
    </div>
  );
}
