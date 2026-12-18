import { useEffect, useState, type ReactNode } from "react";
import { Check, Clock, Columns2, Copy, Dices, Download, Expand, Maximize2, Play, WandSparkles } from "lucide-react";
import type { GenerationRecord, MediaAudioOutput, MediaImageOutput, MediaVideoOutput } from "../../engine/types";
import { cn } from "../../lib/cn";
import { formatBytes, formatClock, formatElapsed } from "../../lib/format";
import { useCopyFlag, useObjectUrl, useObjectUrls } from "../../lib/hooks";
import { downloadItem, itemQuickFacts, primaryOutput } from "../../lib/item";
import { useLightboxStore } from "../../store/lightbox";
import { useStudioStore } from "../../store/studio";
import { AudioPlayer } from "../media/AudioPlayer";
import { Button, IconButton } from "../ui/button";

function FrameHeader({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-line bg-panel/50 px-3.5">
      <div className="flex min-w-0 items-center gap-2 overflow-hidden font-mono text-[11px] tabular-nums text-fg-3">{left}</div>
      {right && <div className="flex shrink-0 items-center gap-0.5">{right}</div>}
    </div>
  );
}

function Separator() {
  return <span className="text-fg-5">·</span>;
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
    <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface/30 animate-rise">
      <FrameHeader
        left={
          <>
            <span className="text-fg-2">
              {output.width} × {output.height}
            </span>
            <Separator />
            <span className="text-fg-4">PNG</span>
            {item.task === "upscale" && item.input && (
              <>
                <Separator />
                <span className="hidden text-fg-4 sm:inline">
                  {item.input.width}×{item.input.height} → {output.width}×{output.height}
                </span>
              </>
            )}
          </>
        }
        right={
          <>
            {canCompare && (
              <Button variant={compare ? "secondary" : "ghost"} size="xs" icon={<Columns2 className="size-3.5" />} onClick={() => setCompare((v) => !v)} aria-pressed={compare}>
                Compare
              </Button>
            )}
            <IconButton label="Open in viewer" size="sm" onClick={() => open([item], 0)}>
              <Maximize2 className="size-3.5" />
            </IconButton>
          </>
        }
      />

      <div className="dot-grid relative flex flex-1 items-center justify-center p-4 sm:p-8">
        {showWipe ? (
          <div className="relative inline-block max-w-full select-none">
            <img
              src={url ?? undefined}
              alt={item.prompt ?? "Result"}
              className="block max-h-[min(58dvh,580px)] max-w-full rounded-lg border border-white/[0.08] object-contain shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]"
              draggable={false}
            />
            <div className="absolute inset-0 overflow-hidden rounded-lg" style={{ clipPath: `inset(0 ${100 - wipe}% 0 0)` }}>
              <img src={beforeUrl ?? undefined} alt="Original" className="absolute inset-0 h-full w-full rounded-lg object-cover" draggable={false} />
            </div>
            {wipe > 8 && (
              <span className="pointer-events-none absolute left-3 top-3 rounded bg-black/70 px-1.5 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.1em] text-white backdrop-blur-sm">Before</span>
            )}
            {wipe < 92 && (
              <span className="pointer-events-none absolute right-3 top-3 rounded bg-black/70 px-1.5 py-1 font-mono text-[10px] uppercase leading-none tracking-[0.1em] text-white backdrop-blur-sm">After</span>
            )}
            <div className="pointer-events-none absolute inset-y-0 w-[2px] -translate-x-1/2 bg-white shadow-[0_0_16px_rgba(0,0,0,0.6)]" style={{ left: `${wipe}%` }}>
              <span className="absolute left-1/2 top-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-fg text-[#0a0b0d] shadow-xl">
                <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
          <button type="button" onClick={() => open([item], 0)} className="group relative block max-w-full cursor-zoom-in rounded-lg outline-none" title="Open in viewer">
            <img
              src={url ?? undefined}
              alt={item.prompt ?? "Generated image"}
              className="block max-h-[min(58dvh,580px)] max-w-full rounded-lg border border-white/[0.08] object-contain shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] animate-fade-in"
            />
            <span className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 translate-y-1.5 items-center gap-1.5 rounded-md border border-white/10 bg-black/65 px-2.5 py-1.5 text-[11px] font-medium text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover:translate-y-0 group-hover:opacity-100">
              <Maximize2 className="size-3" /> Open viewer
            </span>
          </button>
        )}
      </div>

      <ResultFooter item={item} />
    </div>
  );
}

function VideoResult({ item, output }: { item: GenerationRecord; output: MediaVideoOutput }) {
  const videoUrl = useObjectUrl(output.blob);
  const posterUrl = useObjectUrl(output.poster);
  const filmUrls = useObjectUrls(output.filmstrip);
  const open = useLightboxStore((s) => s.open);

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface/30 animate-rise">
      <FrameHeader
        left={
          <>
            <span className="text-fg-2">
              {output.width} × {output.height}
            </span>
            <Separator />
            <span className="text-fg-4">
              {output.frames} f · {output.fps} fps · MP4
            </span>
          </>
        }
        right={
          <IconButton label="Open in viewer" size="sm" onClick={() => open([item], 0)}>
            <Maximize2 className="size-3.5" />
          </IconButton>
        }
      />
      <div className="dot-grid relative flex flex-1 flex-col items-center justify-center gap-4 p-4 sm:p-8">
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
            className="max-h-[min(46dvh,460px)] w-auto max-w-full rounded-lg border border-line bg-black object-contain shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] animate-fade-in"
          />
        ) : (
          <img src={posterUrl ?? undefined} alt={item.prompt ?? "Video poster"} className="max-h-[min(46dvh,460px)] w-auto max-w-full rounded-lg border border-line object-contain shadow-2xl animate-fade-in" />
        )}
        {!videoUrl && (
          <p className="max-w-lg rounded-lg border border-amber-400/15 bg-amber-400/[0.045] px-3 py-2 text-center text-[11.5px] leading-relaxed text-amber-100/80">
            MP4 encoding isn't available in this browser, so the poster and filmstrip were saved instead. Use desktop Chrome or Edge for H.264 playback.
          </p>
        )}
        {filmUrls.length > 1 && (
          <div className="flex w-full max-w-[560px] items-center gap-1.5">
            {filmUrls.map((src, index) => {
              const second = Math.round((index * (output.frames - 1)) / Math.max(1, filmUrls.length - 1)) / output.fps;
              return (
                <div key={index} className="relative min-w-0 flex-1 overflow-hidden rounded-md border border-line bg-black/40">
                  <img src={src} alt={`Frame at ${second.toFixed(1)} s`} className="aspect-video w-full object-cover opacity-80 transition-opacity hover:opacity-100" />
                  <span className="absolute bottom-1 left-1.5 rounded bg-black/70 px-1 py-0.5 font-mono text-[9.5px] tabular-nums text-white/90">{second.toFixed(1)}s</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <ResultFooter item={item} />
    </div>
  );
}

function AudioResult({ item, output }: { item: GenerationRecord; output: MediaAudioOutput }) {
  const open = useLightboxStore((s) => s.open);
  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface/30 animate-rise">
      <FrameHeader
        left={
          <>
            <span className="text-fg-2">{formatClock(output.duration)}</span>
            <Separator />
            <span className="text-fg-4">WAV · 48 kHz stereo</span>
          </>
        }
        right={
          <IconButton label="Open in viewer" size="sm" onClick={() => open([item], 0)}>
            <Maximize2 className="size-3.5" />
          </IconButton>
        }
      />
      <div className="dot-grid relative flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[580px] rounded-xl border border-line bg-panel/80 p-5 sm:p-6">
          <AudioPlayer blob={output.blob} peaks={output.peaks} duration={output.duration} sampleRate={output.sampleRate} channels={output.channels} />
        </div>
      </div>
      <ResultFooter item={item} />
    </div>
  );
}

function ResultFooter({ item }: { item: GenerationRecord }) {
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
          : `Poster · ${formatBytes(output.poster.size)}`
        : `WAV · ${formatBytes(output.blob.size)}`;

  return (
    <div className="flex flex-col gap-3 border-t border-line bg-panel/50 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px]">
          <span className="font-medium text-fg">{item.modelName}</span>
          {facts.map((fact) => (
            <span key={fact} className="font-mono text-[11px] tabular-nums text-fg-4">
              {fact}
            </span>
          ))}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-fg-4">
          {item.seed !== null && item.seed !== undefined && (
            <button
              type="button"
              onClick={() => copy(String(item.seed))}
              title="Copy seed"
              className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-fg-3 transition-colors hover:text-fg"
            >
              {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />} seed {item.seed}
            </button>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" /> {formatElapsed(item.durationMs / 1000)} to generate
          </span>
          <span className="inline-flex items-center gap-1 text-fg-5">
            <Check className="size-3 text-emerald-400/70" /> saved locally
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          disabled={generating}
          icon={item.task === "upscale" ? <Play className="size-3 fill-current" /> : <Dices className="size-3.5" />}
          onClick={generateVariation}
          title={item.task === "upscale" ? "Run again with the current settings" : "Run again with a fresh random seed"}
        >
          {item.task === "upscale" ? "Run again" : "Variation"}
        </Button>
        {output.kind === "image" && (
          <>
            <Button variant="secondary" size="sm" disabled={generating} icon={<WandSparkles className="size-3.5" />} onClick={() => void sendImageToTask(output.blob, "edit")} title="Use this picture as a reference in Edit">
              Edit
            </Button>
            <Button variant="secondary" size="sm" disabled={generating} icon={<Expand className="size-3.5" />} onClick={() => void sendImageToTask(output.blob, "upscale")} title="Send this picture to Upscale">
              Upscale
            </Button>
          </>
        )}
        <Button variant="primary" size="sm" icon={<Download className="size-3.5" />} onClick={() => downloadItem(item)} className="ml-0.5">
          {downloadLabel}
        </Button>
      </div>
    </div>
  );
}

export function ResultStage({ item }: { item: GenerationRecord }) {
  const output = primaryOutput(item);
  return (
    <div className={cn("flex flex-1 flex-col")}>
      {output.kind === "image" && <ImageResult item={item} output={output} />}
      {output.kind === "video" && <VideoResult item={item} output={output} />}
      {output.kind === "audio" && <AudioResult item={item} output={output} />}
    </div>
  );
}
