import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Database,
  Download,
  GalleryHorizontalEnd,
  Heart,
  Image as ImageIcon,
  Play,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { findModel, TASKS } from "../../engine/catalog";
import type { GalleryItem, TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { formatBytes, formatClock, formatRelativeTime } from "../../lib/format";
import { useObjectUrl } from "../../lib/hooks";
import { downloadItem, itemTitle, primaryOutput } from "../../lib/item";
import { themeVars } from "../../lib/theme";
import { filterGallery, useGalleryStore, type GalleryFilter } from "../../store/gallery";
import { useLightboxStore } from "../../store/lightbox";
import { useStudioStore } from "../../store/studio";
import { toast } from "../../store/toasts";
import { AudioArtwork, WaveformBars } from "../media/WaveformBars";
import { Modal } from "../ui/primitives";

const FILTERS: { id: GalleryFilter; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "image", label: "Images" },
  { id: "edit", label: "Edits" },
  { id: "upscale", label: "Upscales" },
  { id: "video", label: "Videos" },
  { id: "music", label: "Music" },
  { id: "favorite", label: "Favourites" },
];

const TASK_ICON: Record<TaskId, typeof ImageIcon> = {
  image: ImageIcon,
  edit: Sparkles,
  upscale: Sparkles,
  video: Play,
  music: Play,
};

function GalleryCard({ item, onOpen }: { item: GalleryItem; onOpen: () => void }) {
  const output = primaryOutput(item);
  const imgUrl = useObjectUrl(output.kind === "image" ? (output.thumb ?? output.blob) : output.kind === "video" ? output.poster : null);
  const toggleFavorite = useGalleryStore((s) => s.toggleFavorite);
  const remove = useGalleryStore((s) => s.remove);
  const theme = TASKS[item.task].theme;
  const Icon = TASK_ICON[item.task];

  return (
    <article
      style={themeVars(theme)}
      className="group relative mb-4 break-inside-avoid overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-900/70 transition-all duration-300 hover:border-white/[0.16] hover:shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] animate-rise"
    >
      <button type="button" onClick={onOpen} className="block w-full text-left outline-none" aria-label={`Open ${itemTitle(item)}`}>
        <div className="relative overflow-hidden bg-ink-950/60">
          {output.kind === "image" && <img src={imgUrl ?? undefined} alt={itemTitle(item)} loading="lazy" decoding="async" className="block max-h-[460px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]" />}

          {output.kind === "video" && (
            <>
              <img src={imgUrl ?? undefined} alt={itemTitle(item)} loading="lazy" decoding="async" className="block max-h-[460px] w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]" style={{ aspectRatio: `${output.width} / ${output.height}` }} />
              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="flex size-12 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                  <Play className="size-5 translate-x-[1.5px] fill-current" />
                </span>
              </span>
              <span className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-md bg-black/70 px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums text-white backdrop-blur-md">
                {(output.frames / output.fps).toFixed(1)} s · {output.width}×{output.height}
              </span>
              {!output.blob && <span className="absolute bottom-2.5 left-2.5 rounded-md bg-amber-500/85 px-1.5 py-0.5 text-[10px] font-semibold text-amber-950">poster only</span>}
            </>
          )}

          {output.kind === "audio" && (
            <div className="relative flex flex-col gap-3 overflow-hidden p-4 pb-3">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_80%_at_15%_0%,rgba(var(--accent-rgb),0.28),transparent_65%)]" />
              <div className="relative flex items-center gap-3">
                <AudioArtwork playing={false} compact />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-white">Generated track</div>
                  <div className="mt-0.5 font-mono text-[11px] text-mist-400">
                    {formatClock(output.duration)} · 48 kHz stereo · WAV
                  </div>
                </div>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full accent-bg shadow-[0_8px_20px_-8px_var(--accent-from)] transition-transform duration-300 group-hover:scale-110" style={{ color: theme.fg }}>
                  <Play className="size-4 translate-x-[1px] fill-current" />
                </span>
              </div>
              <div className="relative h-14">
                <WaveformBars peaks={output.peaks} muted />
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
            <span className="pointer-events-none inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/55 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-md">
              <Icon className="size-3" /> {TASKS[item.task].label}
            </span>
          </div>
        </div>
      </button>

      <div className="pointer-events-none absolute right-2.5 top-2.5 flex items-center gap-1 opacity-100 transition-opacity duration-200 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
        <button
          type="button"
          aria-label={item.favorite ? "Remove from favourites" : "Add to favourites"}
          onClick={() => {
            void toggleFavorite(item.id);
          }}
          className={cn(
            "pointer-events-auto flex size-8 items-center justify-center rounded-full border border-white/10 bg-black/55 backdrop-blur-md transition hover:bg-black/75",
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
          className="pointer-events-auto flex size-8 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white/80 backdrop-blur-md transition hover:bg-black/75 hover:text-white"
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
          className="pointer-events-auto flex size-8 items-center justify-center rounded-full border border-white/10 bg-black/55 text-white/80 backdrop-blur-md transition hover:border-rose-400/40 hover:bg-rose-500/25 hover:text-rose-100"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>

      <button type="button" onClick={onOpen} className="block w-full px-3.5 pb-3 pt-3 text-left">
        <p className={cn("line-clamp-2 text-[13px] leading-snug text-mist-100", item.task === "upscale" && "font-medium")}>{itemTitle(item)}</p>
        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11.5px] text-mist-500">
          <span className="truncate">{item.modelName}</span>
          <span className="shrink-0">{formatRelativeTime(item.createdAt)}</span>
        </div>
      </button>
    </article>
  );
}

function useStorageInfo(refreshKey: number) {
  const [info, setInfo] = useState<{ usage: number | null; quota: number | null; persisted: boolean | null }>({ usage: null, quota: null, persisted: null });
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const estimate = (await navigator.storage?.estimate?.()) ?? {};
        let persisted: boolean | null = null;
        try {
          persisted = (await navigator.storage?.persisted?.()) ?? null;
        } catch {
          persisted = null;
        }
        if (!cancelled) setInfo({ usage: estimate.usage ?? null, quota: estimate.quota ?? null, persisted });
      } catch {
        // storage API may be unavailable
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);
  return info;
}

export function GalleryView() {
  const items = useGalleryStore((s) => s.items);
  const loaded = useGalleryStore((s) => s.loaded);
  const filter = useGalleryStore((s) => s.filter);
  const setFilter = useGalleryStore((s) => s.setFilter);
  const clear = useGalleryStore((s) => s.clear);
  const init = useGalleryStore((s) => s.init);
  const setView = useStudioStore((s) => s.setView);
  const openLightbox = useLightboxStore((s) => s.open);
  const [confirmClear, setConfirmClear] = useState(false);
  const [storageRefresh, setStorageRefresh] = useState(0);
  const storage = useStorageInfo(storageRefresh + items.length);

  useEffect(() => {
    void init();
  }, [init]);

  const filtered = useMemo(() => filterGallery(items, filter), [items, filter]);
  const counts = useMemo(() => {
    const base: Record<string, number> = { all: items.length, favorite: items.filter((i) => i.favorite).length };
    for (const item of items) base[item.task] = (base[item.task] ?? 0) + 1;
    return base;
  }, [items]);
  const activeModel = items[0] ? findModel(items[0].modelId) : undefined;

  const requestPersistence = async () => {
    try {
      const granted = await navigator.storage?.persist?.();
      setStorageRefresh((n) => n + 1);
      if (granted) toast.success("Storage persisted", "The browser will keep your gallery and model cache between visits.");
      else toast.info("Not persisted yet", "Browsers grant persistent storage after you engage with the site or install it.");
    } catch {
      toast.error("Could not request persistent storage");
    }
  };

  return (
    <div className="h-full overflow-y-auto" style={themeVars(TASKS.image.theme)}>
      <div className="mx-auto w-full max-w-[1400px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist-500">
              <GalleryHorizontalEnd className="size-3.5" /> Local library
            </div>
            <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">Your gallery</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-mist-400">
              Every image, video and track you generate lands here automatically. Stored in this browser's IndexedDB — nothing is uploaded, and nothing syncs to another device.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5 text-[12px] text-mist-300">
              <Database className="size-4 text-mist-500" />
              <span>
                {storage.usage !== null ? `${formatBytes(storage.usage)} used` : "Storage info unavailable"}
                {storage.quota !== null ? <span className="text-mist-500"> of {formatBytes(storage.quota)} available</span> : null}
              </span>
              {storage.persisted === false && (
                <button type="button" onClick={() => void requestPersistence()} className="ml-1 inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] font-medium text-mist-200 transition hover:bg-white/[0.08] hover:text-white" title="Ask the browser to keep your gallery and caches">
                  <ShieldCheck className="size-3" /> Persist
                </button>
              )}
              {storage.persisted === true && (
                <span className="ml-1 inline-flex items-center gap-1 text-[11px] text-emerald-300" title="Storage is persisted">
                  <Check className="size-3" /> persisted
                </span>
              )}
            </div>
            {items.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5 text-[12px] font-medium text-mist-300 transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-100"
              >
                <Trash2 className="size-3.5" /> Clear gallery
              </button>
            )}
          </div>
        </div>

        <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            const count = counts[f.id] ?? 0;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition-all duration-200",
                  active ? "border-transparent accent-bg shadow-[0_10px_26px_-14px_var(--accent-from)]" : "border-white/[0.08] bg-white/[0.025] text-mist-300 hover:border-white/[0.18] hover:bg-white/[0.05] hover:text-white",
                )}
                style={active ? { color: "var(--accent-fg, #fff)" } : undefined}
              >
                {f.label}
                <span className={cn("rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums", active ? "bg-black/15" : "bg-white/[0.06] text-mist-400")}>{count}</span>
              </button>
            );
          })}
        </div>

        {!loaded ? (
          <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
            <div className="size-8 animate-spin rounded-full border-2 border-white/15 border-t-white/70" />
            <p className="text-sm text-mist-400">Opening your local gallery…</p>
          </div>
        ) : items.length === 0 ? (
          <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-925/60 px-5 py-20 text-center">
            <div className="pointer-events-none absolute inset-0 bg-grid opacity-25 [mask-image:radial-gradient(60%_60%_at_50%_40%,black,transparent)]" />
            <div className="relative flex size-20 items-center justify-center rounded-[26px] bg-white/[0.04] text-mist-300 ring-1 ring-white/10">
              <GalleryHorizontalEnd className="size-8" />
            </div>
            <h2 className="relative mt-6 font-display text-2xl font-semibold tracking-tight text-white">Nothing here yet</h2>
            <p className="relative mt-2 max-w-md text-sm leading-relaxed text-mist-400">
              Generate your first image, video or song and it will appear here instantly — with its prompt, seed and recipe saved alongside.
            </p>
            <button
              type="button"
              onClick={() => setView("studio")}
              className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-500 via-fuchsia-500 to-orange-400 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_16px_36px_-14px_rgba(217,70,239,0.8)] transition hover:brightness-110"
            >
              <Sparkles className="size-4" /> Start creating
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-[28px] border border-white/[0.08] bg-ink-925/50 px-5 py-20 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-white/[0.04] text-mist-400 ring-1 ring-white/10">
              <X className="size-5" />
            </div>
            <h2 className="font-display text-xl font-semibold text-white">No results in this view</h2>
            <p className="max-w-sm text-sm text-mist-400">
              {filter === "favorite" ? "Tap the heart on a result to keep it in Favourites." : "Generate something for this task or switch back to Everything."}
            </p>
            <div className="mt-1 flex items-center gap-2">
              <button type="button" onClick={() => setFilter("all")} className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-mist-200 transition hover:bg-white/[0.08] hover:text-white">
                Show everything
              </button>
              <button type="button" onClick={() => setView("studio")} className="inline-flex items-center gap-1.5 rounded-xl accent-bg px-3.5 py-2 text-xs font-semibold text-white" style={{ color: "var(--accent-fg, #fff)" }}>
                <Plus className="size-3.5" /> Create
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="columns-1 gap-4 sm:columns-2 xl:columns-3 2xl:columns-4">
              {filtered.map((item, index) => (
                <GalleryCard key={item.id} item={item} onOpen={() => openLightbox(filtered, index)} />
              ))}
            </div>
            {activeModel && (
              <p className="pb-2 text-center text-[11px] text-mist-600">
                {items.length} local {items.length === 1 ? "result" : "results"} · newest made with {activeModel.name} · click any card for its full recipe
              </p>
            )}
          </>
        )}
      </div>

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} className="max-w-md" label="Clear gallery">
        <div className="p-6">
          <div className="flex size-11 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-400/10 text-rose-200">
            <Trash2 className="size-5" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold tracking-tight text-white">Clear the whole gallery?</h2>
          <p className="mt-2 text-sm leading-relaxed text-mist-400">
            This permanently deletes all {items.length} local {items.length === 1 ? "result" : "results"}, including {counts.favorite ?? 0} favourite{counts.favorite === 1 ? "" : "s"}. Cached model weights stay untouched.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmClear(false)} data-autofocus className="rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-mist-200 transition hover:bg-white/[0.08] hover:text-white">
              Keep them
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                setFilter("all");
                void clear();
                toast.info("Gallery cleared");
              }}
              className="rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400"
            >
              Delete everything
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
