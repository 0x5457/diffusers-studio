import { useEffect, useMemo, useState } from "react";
import { Database, Download, GalleryHorizontalEnd, Heart, Play, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { TASKS } from "../../engine/catalog";
import type { GalleryItem } from "../../engine/types";
import { cn } from "../../lib/cn";
import { formatBytes, formatClock, formatRelativeTime } from "../../lib/format";
import { useObjectUrl } from "../../lib/hooks";
import { downloadItem, itemTitle, primaryOutput } from "../../lib/item";
import { gallerySizeBytes, requestPersistentStorage } from "../../lib/storage";
import { themeVars } from "../../lib/theme";
import { filterGallery, useGalleryStore, type GalleryFilter } from "../../store/gallery";
import { useLightboxStore } from "../../store/lightbox";
import { useStudioStore } from "../../store/studio";
import { toast } from "../../store/toasts";
import { AudioArtwork, WaveformBars } from "../media/WaveformBars";
import { Button } from "../ui/button";
import { DialogDescription, DialogTitle, Modal } from "../ui/dialog";

const FILTERS: { id: GalleryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "image", label: "Images" },
  { id: "edit", label: "Edits" },
  { id: "upscale", label: "Upscales" },
  { id: "video", label: "Videos" },
  { id: "music", label: "Music" },
  { id: "favorite", label: "Favourites" },
];

function GalleryCard({ item, onOpen }: { item: GalleryItem; onOpen: () => void }) {
  const output = primaryOutput(item);
  const imgUrl = useObjectUrl(output.kind === "image" ? (output.thumb ?? output.blob) : output.kind === "video" ? output.poster : null);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const remove = useGalleryStore((s) => s.remove);
  const theme = TASKS[item.task].theme;

  return (
    <article style={themeVars(theme)} className="group relative mb-4 break-inside-avoid overflow-hidden rounded-lg border border-line bg-surface/60 transition-colors duration-200 hover:border-line-strong animate-rise">
      <button type="button" onClick={onOpen} className="block w-full text-left outline-none" aria-label={`Open ${itemTitle(item)}`}>
        <div className="relative overflow-hidden bg-panel">
          {output.kind === "image" && (
            <img src={imgUrl ?? undefined} alt={itemTitle(item)} loading="lazy" decoding="async" className="block max-h-[440px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]" />
          )}

          {output.kind === "video" && (
            <>
              <img
                src={imgUrl ?? undefined}
                alt={itemTitle(item)}
                loading="lazy"
                decoding="async"
                className="block max-h-[440px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                style={{ aspectRatio: `${output.width} / ${output.height}` }}
              />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex size-10 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white backdrop-blur-md transition-transform duration-200 group-hover:scale-105">
                  <Play className="size-4 translate-x-[1px] fill-current" />
                </span>
              </span>
              <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-white/90 backdrop-blur-sm">
                {(output.frames / output.fps).toFixed(1)} s · {output.width}×{output.height}
              </span>
            </>
          )}

          {output.kind === "audio" && (
            <div className="relative flex flex-col gap-3.5 bg-panel p-4">
              <div className="dot-grid-fine pointer-events-none absolute inset-0 opacity-50" />
              <div className="relative flex items-center gap-3">
                <AudioArtwork playing={false} compact />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium text-fg">Generated track</div>
                  <div className="mt-0.5 font-mono text-[10.5px] text-fg-4">
                    {formatClock(output.duration)} · 48 kHz stereo
                  </div>
                </div>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-fg text-[#0a0b0d] transition-transform duration-200 group-hover:scale-105">
                  <Play className="size-3.5 translate-x-[1px] fill-current" />
                </span>
              </div>
              <div className="relative h-14">
                <WaveformBars peaks={output.peaks} muted />
              </div>
            </div>
          )}
        </div>
      </button>

      <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-1 opacity-100 transition-opacity duration-150 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
        <button
          type="button"
          aria-label={item.favorite ? "Remove from favourites" : "Add to favourites"}
          onClick={() => void toggleFavorite(item.id)}
          className={cn(
            "pointer-events-auto flex size-7 items-center justify-center rounded-md border border-white/10 bg-black/65 backdrop-blur-md transition-colors hover:bg-black/85",
            item.favorite ? "text-rose-300" : "text-white/80 hover:text-white",
          )}
        >
          <Heart className={cn("size-3.5", item.favorite && "fill-current")} />
        </button>
        <button
          type="button"
          aria-label="Download"
          onClick={() => {
            downloadItem(item);
            toast.success("Download started", itemTitle(item).slice(0, 64));
          }}
          className="pointer-events-auto flex size-7 items-center justify-center rounded-md border border-white/10 bg-black/65 text-white/80 backdrop-blur-md transition-colors hover:bg-black/85 hover:text-white"
        >
          <Download className="size-3.5" />
        </button>
        <button
          type="button"
          aria-label="Delete from gallery"
          onClick={() => {
            void remove(item.id);
            toast.info("Removed from gallery");
          }}
          className="pointer-events-auto flex size-7 items-center justify-center rounded-md border border-white/10 bg-black/65 text-white/80 backdrop-blur-md transition-colors hover:border-red-400/40 hover:bg-red-500/40 hover:text-white"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>

      <div className="pointer-events-none absolute left-2 top-2 inline-flex h-6 items-center gap-1.5 rounded-md border border-white/10 bg-black/65 px-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.08em] text-white/90 backdrop-blur-md">
        <span className="size-1.5 rounded-full" style={{ background: `rgb(${theme.rgb})` }} />
        {TASKS[item.task].label}
      </div>

      <button type="button" onClick={onOpen} className="block w-full px-3 py-2.5 text-left">
        <p className={cn("line-clamp-2 text-[12.5px] leading-snug text-fg-2", item.task === "upscale" && "font-medium")}>{itemTitle(item)}</p>
        <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[10.5px] text-fg-5">
          <span className="truncate">{item.modelName}</span>
          <span className="shrink-0">{formatRelativeTime(item.createdAt)}</span>
        </div>
      </button>
    </article>
  );
}

export function GalleryView() {
  const items = useGalleryStore((s) => s.items);
  const loaded = useGalleryStore((s) => s.loaded);
  const filter = useGalleryStore((s) => s.filter);
  const setFilter = useGalleryStore((s) => s.setFilter);
  const clear = useGalleryStore((s) => s.clear);
  const init = useGalleryStore((s) => s.init);
  const openTask = useStudioStore((s) => s.openTask);
  const openLightbox = useLightboxStore((s) => s.open);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    void init();
  }, [init]);

  const filtered = useMemo(() => filterGallery(items, filter), [items, filter]);
  const counts = useMemo(() => {
    const base: Record<string, number> = { all: items.length, favorite: items.filter((i) => i.favorite).length };
    for (const item of items) base[item.task] = (base[item.task] ?? 0) + 1;
    return base;
  }, [items]);
  const sizeBytes = useMemo(() => gallerySizeBytes(items), [items]);

  const askPersist = async () => {
    const ok = await requestPersistentStorage();
    if (ok) toast.success("Storage persisted", "The browser will keep your gallery and model cache between visits.");
    else toast.info("Not persisted yet", "Browsers often grant persistent storage after repeated visits.");
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="flex items-baseline gap-2.5 text-[24px] font-semibold tracking-[-0.03em] text-fg">
              Gallery
              <span className="font-mono text-[12px] font-normal tracking-normal text-fg-4">{items.length}</span>
            </h1>
            <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-fg-3">
              Every result is stored locally in this browser's IndexedDB with its prompt, lyrics, seed and recipe. Nothing is uploaded or synced.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex h-[30px] items-center gap-2 rounded-lg border border-line bg-surface px-2.5 font-mono text-[11px] text-fg-3">
              <Database className="size-3.5 text-fg-4" />
              {formatBytes(sizeBytes)}
              <span className="text-fg-5">local</span>
              <button type="button" onClick={() => void askPersist()} title="Ask the browser to persist storage" className="ml-0.5 text-fg-4 underline decoration-white/15 underline-offset-2 transition-colors hover:text-fg">
                persist
              </button>
            </div>
            {items.length > 0 && (
              <Button variant="secondary" size="sm" icon={<Trash2 className="size-3.5" />} onClick={() => setConfirmClear(true)}>
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-5 overflow-x-auto overflow-y-hidden border-b border-line">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "-mb-px inline-flex h-9 shrink-0 items-center gap-1.5 border-b-2 text-[13px] transition-colors",
                  active ? "border-fg font-medium text-fg" : "border-transparent text-fg-3 hover:text-fg",
                )}
              >
                {f.label}
                <span className={cn("font-mono text-[10.5px] tabular-nums", active ? "text-fg-3" : "text-fg-5")}>{counts[f.id] ?? 0}</span>
              </button>
            );
          })}
        </div>

        {!loaded ? (
          <div className="flex items-center justify-center gap-2.5 py-28 text-[13px] text-fg-4">
            <span className="size-3.5 animate-spin rounded-full border-[1.5px] border-white/15 border-t-fg-2" /> Opening local gallery…
          </div>
        ) : items.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-surface/30 px-5 py-20 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl border border-line bg-panel text-fg-3">
              <GalleryHorizontalEnd className="size-5" strokeWidth={1.8} />
            </div>
            <h2 className="mt-4 text-[15px] font-medium text-fg">Nothing generated yet</h2>
            <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-fg-3">Generate your first image, video or song — it appears here with its prompt, seed and full recipe.</p>
            <Button variant="primary" size="md" className="mt-5" icon={<Plus className="size-3.5" />} onClick={() => openTask("image")}>
              New generation
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.12] bg-surface/30 px-5 py-16 text-center">
            <h2 className="text-[14px] font-medium text-fg">No results in this view</h2>
            <p className="mt-1.5 max-w-sm text-[12.5px] text-fg-3">
              {filter === "favorite" ? "Tap the heart on any result to keep it in Favourites." : "Generate something for this task, or switch back to All."}
            </p>
            <div className="mt-4 flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => setFilter("all")}>
                Show all
              </Button>
              <Button variant="primary" size="sm" icon={<Plus className="size-3.5" />} onClick={() => openTask("image")}>
                New generation
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-6 columns-1 gap-4 sm:columns-2 xl:columns-3 2xl:columns-4">
            {filtered.map((item, index) => (
              <GalleryCard key={item.id} item={item} onOpen={() => openLightbox(filtered, index)} />
            ))}
          </div>
        )}
      </div>

      <Modal open={confirmClear} onOpenChange={setConfirmClear} className="max-w-[420px]">
        <div className="p-5">
          <div className="flex size-9 items-center justify-center rounded-lg border border-red-400/20 bg-red-400/[0.08] text-red-300">
            <Trash2 className="size-4" />
          </div>
          <DialogTitle className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-fg">Clear the whole gallery?</DialogTitle>
          <DialogDescription className="mt-1.5 text-[13px] leading-relaxed text-fg-3">
            Permanently deletes all {items.length} local {items.length === 1 ? "result" : "results"} ({formatBytes(sizeBytes)}), including {counts.favorite ?? 0} favourite{counts.favorite === 1 ? "" : "s"}. Cached model weights are not touched.
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setConfirmClear(false)}>
              Keep them
            </Button>
            <Button
              variant="danger"
              size="md"
              icon={<Trash2 className="size-3.5" />}
              onClick={() => {
                setConfirmClear(false);
                setFilter("all");
                void clear();
                toast.info("Gallery cleared");
              }}
            >
              Delete everything
            </Button>
          </div>
          <div className="mt-3 flex items-start gap-1.5 text-[11.5px] text-fg-5">
            <ShieldCheck className="mt-[1px] size-3.5 shrink-0" /> Stored in IndexedDB “diffusers-studio” on this device only.
          </div>
        </div>
      </Modal>
    </div>
  );
}
