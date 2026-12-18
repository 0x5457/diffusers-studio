import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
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
import { formatRelativeTime } from "../lib/format";
import { useObjectUrl } from "../lib/hooks";
import { copyText } from "../lib/download";
import { downloadItem, itemParamRows, itemTitle, primaryOutput, TASK_NAMES } from "../lib/item";
import { themeVars } from "../lib/theme";
import { useGalleryStore } from "../store/gallery";
import { useLightboxStore } from "../store/lightbox";
import { useStudioStore } from "../store/studio";
import { toast } from "../store/toasts";
import { AudioPlayer } from "./media/AudioPlayer";
import { Badge, IconButton } from "./ui/primitives";

function LightboxMedia({ item }: { item: GalleryItem }) {
  const output = primaryOutput(item);
  const imageUrl = useObjectUrl(output.kind === "image" ? output.blob : null);
  const videoUrl = useObjectUrl(output.kind === "video" ? output.blob : null);
  const posterUrl = useObjectUrl(output.kind === "video" ? output.poster : null);

  if (output.kind === "image") {
    return <img src={imageUrl ?? undefined} alt={itemTitle(item)} className="max-h-full max-w-full rounded-2xl object-contain shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)] animate-fade" />;
  }
  if (output.kind === "video") {
    return (
      <div className="flex max-h-full w-full max-w-4xl flex-col items-center gap-3">
        {videoUrl ? (
          <video key={videoUrl} src={videoUrl} poster={posterUrl ?? undefined} controls autoPlay loop playsInline className="max-h-[68dvh] w-auto max-w-full rounded-2xl bg-black shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]" />
        ) : (
          <img src={posterUrl ?? undefined} alt={itemTitle(item)} className="max-h-[68dvh] max-w-full rounded-2xl object-contain shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]" />
        )}
        {!videoUrl && (
          <p className="max-w-xl text-center text-xs leading-relaxed text-amber-200/90">
            MP4 playback is unavailable for this result — the browser could not encode H.264 with WebCodecs. The poster frame and gallery entry are intact.
          </p>
        )}
      </div>
    );
  }
  return (
    <div className="surface w-full max-w-2xl p-5 sm:p-6">
      <AudioPlayer blob={output.blob} peaks={output.peaks} duration={output.duration} sampleRate={output.sampleRate} channels={output.channels} />
    </div>
  );
}

function ActionButton({
  icon,
  children,
  onClick,
  tone = "ghost",
  className,
}: {
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
  tone?: "primary" | "ghost" | "danger" | "active";
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-medium transition-all duration-200 active:scale-[0.98]",
        tone === "primary" && "accent-bg shadow-[0_12px_30px_-12px_var(--accent-from)] hover:brightness-110",
        tone === "ghost" && "border border-white/10 bg-white/[0.035] text-mist-100 hover:border-white/20 hover:bg-white/[0.07]",
        tone === "active" && "border border-rose-400/30 bg-rose-400/10 text-rose-200 hover:bg-rose-400/15",
        tone === "danger" && "border border-white/[0.07] bg-transparent text-mist-400 hover:border-rose-400/30 hover:bg-rose-400/10 hover:text-rose-200",
        className,
      )}
      style={tone === "primary" ? { color: "var(--accent-fg, #fff)" } : undefined}
    >
      {icon}
      {children}
    </button>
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
      if (event.key === "Escape") close();
      else if (event.key === "ArrowRight") next();
      else if (event.key === "ArrowLeft") prev();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [item, close, next, prev]);

  if (!item) return null;
  const output = primaryOutput(item);
  const rows = itemParamRows(item);
  const theme = TASKS[item.task].theme;
  const gguf = typeof item.params.ggufFile === "string" ? quantLabel(item.params.ggufFile) : null;

  const onDownload = () => {
    downloadItem(item);
    toast.success("Download started", itemFilenameLabel(item));
  };
  const onCopy = (text: string, label: string) => {
    void copyText(text).then((ok) => (ok ? toast.success(`${label} copied`) : toast.error("Clipboard unavailable", "Select and copy the text manually.")));
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[85] flex flex-col bg-ink-975/96 backdrop-blur-2xl animate-fade"
      style={themeVars(theme)}
      role="dialog"
      aria-modal="true"
      aria-label="Result viewer"
    >
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-white/[0.07] px-4 sm:px-6">
        <Badge tone="accent">{TASKS[item.task].label}</Badge>
        <span className="truncate text-sm font-medium text-mist-200">{item.modelName}</span>
        {items.length > 1 && (
          <span className="ml-1 font-mono text-xs tabular-nums text-mist-500">
            {index + 1} / {items.length}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          {items.length > 1 && (
            <>
              <IconButton label="Previous result" variant="outline" size="sm" onClick={prev}>
                <ChevronLeft className="size-4" />
              </IconButton>
              <IconButton label="Next result" variant="outline" size="sm" onClick={next}>
                <ChevronRight className="size-4" />
              </IconButton>
            </>
          )}
          <IconButton label="Close viewer (Esc)" variant="outline" size="sm" onClick={close}>
            <X className="size-4" />
          </IconButton>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div
          className="relative flex min-h-[42dvh] flex-1 items-center justify-center overflow-hidden p-4 sm:p-6 lg:p-10"
          style={{ background: `radial-gradient(60% 60% at 50% 45%, rgba(${theme.rgb}, 0.12), transparent 70%)` }}
        >
          {items.length > 1 && (
            <>
              <button type="button" aria-label="Previous result" onClick={prev} className="absolute left-3 top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/40 text-mist-200 backdrop-blur-md transition hover:bg-black/60 hover:text-white lg:flex">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" aria-label="Next result" onClick={next} className="absolute right-3 top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/10 bg-black/40 text-mist-200 backdrop-blur-md transition hover:bg-black/60 hover:text-white lg:flex">
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
          <LightboxMedia key={item.id} item={item} />
        </div>

        <aside className="flex max-h-[46dvh] w-full shrink-0 flex-col overflow-y-auto border-t border-white/[0.07] bg-ink-925/80 lg:max-h-none lg:w-[390px] lg:border-l lg:border-t-0">
          <div className="space-y-5 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">{TASK_NAMES[item.task]}</span>
                <span className="text-[11px] text-mist-500">{formatRelativeTime(item.createdAt)}</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl font-semibold leading-snug tracking-tight text-white">{item.task === "upscale" ? itemTitle(item) : item.prompt || itemTitle(item)}</h2>
              {item.prompt && item.task === "music" && (
                <p className="mt-2 text-[13px] leading-relaxed text-mist-300">{item.prompt}</p>
              )}
              {item.negativePrompt && (
                <>
                  <div className="mt-4 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">Negative prompt</div>
                  <p className="mt-1 text-[13px] leading-relaxed text-mist-400">{item.negativePrompt}</p>
                </>
              )}
              {item.task === "music" && item.lyrics && (
                <>
                  <div className="mt-4 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">Lyrics</div>
                  <pre className="mt-1.5 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-black/25 p-3 font-sans text-[12.5px] leading-relaxed text-mist-200">{item.lyrics}</pre>
                </>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <ActionButton tone="primary" icon={<Download className="size-4" />} onClick={onDownload} className="col-span-2">
                {output.kind === "image" ? "Download PNG" : output.kind === "video" ? (output.blob ? "Download MP4" : "Download poster PNG") : "Download WAV"}
              </ActionButton>
              <ActionButton tone="ghost" icon={<RotateCcw className="size-4" />} onClick={() => { close(); void reuseItem(item); }}>
                Reuse settings
              </ActionButton>
              {output.kind === "image" ? (
                <>
                  <ActionButton tone="ghost" icon={<ImagePlus className="size-4" />} onClick={() => { close(); void sendImageToTask(output.blob, "edit"); }}>
                    Edit this
                  </ActionButton>
                  <ActionButton tone="ghost" icon={<ArrowUpRight className="size-4" />} onClick={() => { close(); void sendImageToTask(output.blob, "upscale"); }}>
                    Upscale this
                  </ActionButton>
                  <ActionButton
                    tone={item.favorite ? "active" : "ghost"}
                    icon={<Heart className={cn("size-4", item.favorite && "fill-current")} />}
                    onClick={() => {
                      patchAt(index, { favorite: !item.favorite });
                      void toggleFavorite(item.id);
                    }}
                    className="col-span-2"
                  >
                    {item.favorite ? "Favourited" : "Add to favourites"}
                  </ActionButton>
                </>
              ) : (
                <ActionButton
                  tone={item.favorite ? "active" : "ghost"}
                  icon={<Heart className={cn("size-4", item.favorite && "fill-current")} />}
                  onClick={() => {
                    patchAt(index, { favorite: !item.favorite });
                    void toggleFavorite(item.id);
                  }}
                >
                  {item.favorite ? "Favourited" : "Favourite"}
                </ActionButton>
              )}
            </div>

            <div>
              <div className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.17em] text-mist-500">Recipe</div>
              <dl className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02]">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.05] px-3.5 py-2.5 text-[12.5px]">
                  <dt className="text-mist-500">Model</dt>
                  <dd className="text-right font-medium text-mist-100">
                    {item.modelName}
                    {gguf && <span className="ml-1.5 font-mono text-[11px] text-mist-400">{gguf}</span>}
                  </dd>
                </div>
                {rows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-3 border-b border-white/[0.05] px-3.5 py-2 text-[12.5px] last:border-b-0">
                    <dt className="text-mist-500">{row.label}</dt>
                    <dd className="text-right font-mono text-[11.5px] tabular-nums text-mist-200">{row.value}</dd>
                  </div>
                ))}
              </dl>
              {item.seed !== null && item.seed !== undefined && (
                <button
                  type="button"
                  onClick={() => onCopy(String(item.seed), "Seed")}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-mist-400 transition hover:text-white"
                >
                  <Copy className="size-3.5" /> Copy seed
                </button>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.06] pt-4">
              <code className="truncate font-mono text-[10.5px] text-mist-600" title={item.modelRepo}>
                {item.modelRepo}
              </code>
              <ActionButton
                tone="danger"
                icon={<Trash2 className="size-3.5" />}
                onClick={() => {
                  void removeFromGallery(item.id);
                  removeAt(index);
                  toast.info("Removed from gallery");
                }}
                className="shrink-0 px-2.5 py-2 text-xs"
              >
                Delete
              </ActionButton>
            </div>
          </div>
        </aside>
      </div>
    </div>,
    document.body,
  );
}

function itemFilenameLabel(item: GalleryItem): string {
  const output = primaryOutput(item);
  if (output.kind === "image") return "PNG image saved to your downloads.";
  if (output.kind === "video") return output.blob ? "MP4 video saved to your downloads." : "Poster frame saved to your downloads.";
  return "WAV audio saved to your downloads.";
}
