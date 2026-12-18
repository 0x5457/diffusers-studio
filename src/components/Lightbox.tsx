import { useEffect } from "react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Heart,
  ImagePlus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { TASKS, quantLabel } from "../engine/catalog";
import type { GalleryItem } from "../engine/types";
import { cn } from "../lib/cn";
import { copyText } from "../lib/download";
import { formatRelativeTime } from "../lib/format";
import { useObjectUrl } from "../lib/hooks";
import { downloadItem, itemParamRows, itemTitle, primaryOutput, TASK_NAMES } from "../lib/item";
import { themeVars } from "../lib/theme";
import { useGalleryStore } from "../store/gallery";
import { useLightboxStore } from "../store/lightbox";
import { useStudioStore } from "../store/studio";
import { toast } from "../store/toasts";
import { AudioPlayer } from "./media/AudioPlayer";
import { Button, IconButton } from "./ui/button";
import { DialogContentRaw as RadixDialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from "./ui/dialog";

function LightboxMedia({ item }: { item: GalleryItem }) {
  const output = primaryOutput(item);
  const imageUrl = useObjectUrl(output.kind === "image" ? output.blob : null);
  const videoUrl = useObjectUrl(output.kind === "video" ? output.blob : null);
  const posterUrl = useObjectUrl(output.kind === "video" ? output.poster : null);

  if (output.kind === "image") {
    return <img src={imageUrl ?? undefined} alt={itemTitle(item)} className="max-h-full max-w-full rounded-lg border border-white/[0.06] object-contain shadow-[0_30px_90px_-24px_rgba(0,0,0,0.95)] animate-fade-in" />;
  }
  if (output.kind === "video") {
    return (
      <div className="flex max-h-full w-full max-w-4xl flex-col items-center gap-3">
        {videoUrl ? (
          <video
            key={videoUrl}
            src={videoUrl}
            poster={posterUrl ?? undefined}
            controls
            autoPlay
            loop
            playsInline
            className="max-h-[66dvh] w-auto max-w-full rounded-lg border border-line bg-black shadow-[0_30px_90px_-24px_rgba(0,0,0,0.95)]"
          />
        ) : (
          <img src={posterUrl ?? undefined} alt={itemTitle(item)} className="max-h-[66dvh] max-w-full rounded-lg border border-line object-contain shadow-[0_30px_90px_-24px_rgba(0,0,0,0.95)]" />
        )}
        {!videoUrl && (
          <p className="max-w-xl text-center text-[11.5px] leading-relaxed text-amber-100/80">
            MP4 playback is unavailable for this result — the browser could not encode H.264 with WebCodecs. The poster frame and gallery entry are intact.
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="w-full max-w-[620px] rounded-xl border border-line bg-panel/90 p-5 sm:p-6">
      <AudioPlayer blob={output.blob} peaks={output.peaks} duration={output.duration} sampleRate={output.sampleRate} channels={output.channels} />
    </div>
  );
}

export function LightboxHost() {
  const items = useLightboxStore((s) => s.items);
  const index = useLightboxStore((s) => s.index);
  const close = useLightboxStore((s) => s.close);
  const next = useLightboxStore((s) => s.next);
  const prev = useLightboxStore((s) => s.prev);
  const removeAt = useLightboxStore((s) => s.removeAt);
  const patchAt = useLightboxStore((s) => s.patchAt);
  const reuseItem = useStudioStore((s) => s.reuseItem);
  const sendImageToTask = useStudioStore((s) => s.sendImageToTask);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const removeFromGallery = useGalleryStore((s) => s.remove);
  const item = items[index];

  useEffect(() => {
    if (!item) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") next();
      else if (event.key === "ArrowLeft") prev();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [item, next, prev]);

  const output = item ? primaryOutput(item) : null;
  const theme = item ? TASKS[item.task].theme : TASKS.image.theme;

  return (
    <DialogRoot open={Boolean(item)} onOpenChange={(open) => { if (!open) close(); }}>
      <DialogPortal>
        {item && output ? (
          <>
            <DialogOverlay className="bg-black/80" />
            <RadixDialogContent className="radix-sheet fixed inset-0 z-[110] flex flex-col bg-bg focus:outline-none" style={themeVars(theme)}>
              <DialogTitle className="sr-only">{itemTitle(item)}</DialogTitle>

              <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-3.5 sm:px-4">
                <span className="inline-flex items-center gap-2 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-fg-3">
                  <span className="size-1.5 rounded-full" style={{ background: `rgb(${theme.rgb})` }} />
                  {TASKS[item.task].label}
                </span>
                <span className="hidden h-3.5 w-px bg-line sm:block" />
                <span className="truncate text-[12.5px] text-fg-2">{item.modelName}</span>
                {items.length > 1 && (
                  <span className="ml-1 font-mono text-[11px] tabular-nums text-fg-4">
                    {index + 1} / {items.length}
                  </span>
                )}
                <div className="ml-auto flex items-center gap-1">
                  {items.length > 1 && (
                    <>
                      <IconButton label="Previous result (←)" size="sm" onClick={prev}>
                        <ChevronLeft className="size-4" />
                      </IconButton>
                      <IconButton label="Next result (→)" size="sm" onClick={next}>
                        <ChevronRight className="size-4" />
                      </IconButton>
                    </>
                  )}
                  <span className="mx-1 h-3.5 w-px bg-line" />
                  <IconButton label="Close viewer (Esc)" size="sm" onClick={close}>
                    <X className="size-4" />
                  </IconButton>
                </div>
              </div>

              <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
                <div className="dot-grid relative flex min-h-[40dvh] flex-1 items-center justify-center overflow-hidden p-4 sm:p-6 lg:p-10">
                  <div className="pointer-events-none absolute inset-0 opacity-[0.07]" style={{ background: `radial-gradient(55% 55% at 50% 45%, rgb(${theme.rgb}), transparent 70%)` }} />
                  {items.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous result"
                        onClick={prev}
                        className="absolute left-3 top-1/2 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-panel/80 text-fg-2 backdrop-blur-md transition-colors hover:border-line-strong hover:text-fg lg:flex"
                      >
                        <ChevronLeft className="size-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next result"
                        onClick={next}
                        className="absolute right-3 top-1/2 z-10 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-panel/80 text-fg-2 backdrop-blur-md transition-colors hover:border-line-strong hover:text-fg lg:flex"
                      >
                        <ChevronRight className="size-4" />
                      </button>
                    </>
                  )}
                  <LightboxMedia key={item.id} item={item} />
                </div>

                <aside className="flex max-h-[48dvh] w-full shrink-0 flex-col overflow-y-auto border-t border-line bg-panel lg:max-h-none lg:w-[372px] lg:border-l lg:border-t-0">
                  <div className="space-y-5 p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="overline">{TASK_NAMES[item.task]}</span>
                        <span className="font-mono text-[10.5px] text-fg-5">{formatRelativeTime(item.createdAt)}</span>
                      </div>
                      <h2 className="mt-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-fg">{item.task === "upscale" ? itemTitle(item) : item.prompt || itemTitle(item)}</h2>
                      {item.prompt && item.task === "music" && <p className="mt-2 text-[12.5px] leading-relaxed text-fg-3">{item.prompt}</p>}
                      {item.negativePrompt && (
                        <>
                          <div className="overline mt-4">Negative prompt</div>
                          <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-3">{item.negativePrompt}</p>
                        </>
                      )}
                      {item.task === "music" && item.lyrics && (
                        <>
                          <div className="overline mt-4">Lyrics</div>
                          <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap rounded-lg border border-line bg-surface p-3 font-sans text-[12px] leading-relaxed text-fg-2">{item.lyrics}</pre>
                        </>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <Button
                        variant="primary"
                        size="md"
                        className="col-span-2"
                        icon={<Download className="size-3.5" />}
                        onClick={() => {
                          downloadItem(item);
                          toast.success("Download started");
                        }}
                      >
                        {output.kind === "image" ? "Download PNG" : output.kind === "video" ? (output.blob ? "Download MP4" : "Download poster PNG") : "Download WAV"}
                      </Button>
                      <Button variant="secondary" size="md" icon={<RotateCcw className="size-3.5" />} onClick={() => { close(); void reuseItem(item); }}>
                        Reuse settings
                      </Button>
                      {output.kind === "image" ? (
                        <>
                          <Button variant="secondary" size="md" icon={<ImagePlus className="size-3.5" />} onClick={() => { close(); void sendImageToTask(output.blob, "edit"); }}>
                            Edit this
                          </Button>
                          <Button variant="secondary" size="md" icon={<ArrowUpRight className="size-3.5" />} onClick={() => { close(); void sendImageToTask(output.blob, "upscale"); }}>
                            Upscale this
                          </Button>
                        </>
                      ) : null}
                      <Button
                        variant="secondary"
                        size="md"
                        className={output.kind === "image" ? "col-span-2" : "col-span-1"}
                        icon={<Heart className={cn("size-3.5", item.favorite && "fill-rose-400 text-rose-400")} />}
                        onClick={() => {
                          patchAt(index, { favorite: !item.favorite });
                          void toggleFavorite(item.id);
                        }}
                      >
                        {item.favorite ? "Favourited" : "Add to favourites"}
                      </Button>
                    </div>

                    <div>
                      <div className="overline mb-2">Recipe</div>
                      <dl className="border-t border-line text-[12.5px]">
                        <div className="flex items-center justify-between gap-3 border-b border-line py-2">
                          <dt className="text-fg-4">Model</dt>
                          <dd className="text-right font-medium text-fg-2">
                            {item.modelName}
                            {typeof item.params.ggufFile === "string" && <span className="ml-1.5 font-mono text-[11px] text-fg-4">{quantLabel(item.params.ggufFile)}</span>}
                          </dd>
                        </div>
                        {itemParamRows(item).map((row) => (
                          <div key={row.label} className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-b-0">
                            <dt className="text-fg-4">{row.label}</dt>
                            <dd className="text-right font-mono text-[11.5px] tabular-nums text-fg-2">{row.value}</dd>
                          </div>
                        ))}
                      </dl>
                      {item.seed !== null && item.seed !== undefined && (
                        <button
                          type="button"
                          onClick={() => {
                            void copyText(String(item.seed)).then((ok) => (ok ? toast.success("Seed copied") : toast.error("Clipboard unavailable")));
                          }}
                          className="mt-2.5 inline-flex items-center gap-1.5 text-[11.5px] text-fg-4 transition-colors hover:text-fg"
                        >
                          <Copy className="size-3.5" /> Copy seed
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                      <code className="truncate font-mono text-[10px] text-fg-5" title={item.modelRepo}>
                        {item.modelRepo}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          void removeFromGallery(item.id);
                          removeAt(index);
                          toast.info("Removed from gallery");
                        }}
                        className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium text-fg-4 transition-colors hover:bg-red-500/10 hover:text-red-300"
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            </RadixDialogContent>
          </>
        ) : null}
      </DialogPortal>
    </DialogRoot>
  );
}
