import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, Database, HardDrive, RefreshCw, ShieldCheck, Trash2, TriangleAlert } from "lucide-react";
import { findModel } from "../../engine/catalog";
import { engine } from "../../engine/runner";
import { cn } from "../../lib/cn";
import { formatBytes } from "../../lib/format";
import {
  clearModelCache,
  deleteCacheBucket,
  deleteModelDatabase,
  gallerySizeBytes,
  readStorageReport,
  requestPersistentStorage,
  type StorageReport,
} from "../../lib/storage";
import { navigateTo, paths } from "../../lib/router";
import { useGalleryStore } from "../../store/gallery";
import { useStudioStore } from "../../store/studio";
import { toast } from "../../store/toasts";
import { Button, IconButton, Spinner } from "../ui/button";
import { DialogDescription, DialogTitle, Modal } from "../ui/dialog";

type PendingAction = "model" | "everything" | null;

export function StorageView() {
  const [report, setReport] = useState<StorageReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [working, setWorking] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);
  const galleryItems = useGalleryStore((s) => s.items);
  const galleryLoaded = useGalleryStore((s) => s.loaded);
  const clearGallery = useGalleryStore((s) => s.clear);
  const pipeline = useStudioStore((s) => s.pipeline);
  const loadedModel = pipeline.loaded ? findModel(pipeline.loaded.modelId) : undefined;

  const refresh = useCallback(async (initial = false) => {
    if (initial) setLoading(true);
    else setRefreshing(true);
    try {
      setReport(await readStorageReport());
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh(true);
  }, [refresh]);

  const galleryBytes = useMemo(() => gallerySizeBytes(galleryItems), [galleryItems]);
  const modelDatabases = useMemo(() => (report?.databases ?? []).filter((db) => !db.app), [report]);
  const appDatabase = useMemo(() => report?.databases.find((db) => db.app), [report]);
  const cacheNames = report?.cacheNames ?? [];

  const totalUsage = report?.usage ?? 0;
  const quota = report?.quota ?? 0;
  const indexedDBBytes = report?.indexedDBBytes ?? 0;
  const cacheBytes = report?.cacheStorageBytes ?? 0;
  // IndexedDB outside the gallery is weight cache + library metadata.
  const weightsBytes = Math.max(0, indexedDBBytes - galleryBytes);
  const accounted = galleryBytes + weightsBytes + cacheBytes;
  const otherBytes = Math.max(0, totalUsage - accounted);

  const segment = (bytes: number) => (quota > 0 ? `${(bytes / quota) * 100}%` : "0%");

  const persist = async () => {
    const granted = await requestPersistentStorage();
    if (granted) toast.success("Storage persisted", "The browser will keep your gallery and model cache between visits.");
    else toast.info("Not persisted yet", "Browsers often grant persistent storage after repeated visits or engagement.");
    void refresh();
  };

  /** Eject any loaded pipeline so Diffusers.js closes its database connections before deletion. */
  const releasePipeline = async () => {
    if (pipeline.status === "generating" || pipeline.status === "loading") return false;
    if (engine.loaded) {
      await engine.dispose();
      useStudioStore.setState({ pipeline: { status: "idle", loaded: null, loading: null, load: null, error: null } });
      await new Promise((resolve) => window.setTimeout(resolve, 120));
    }
    return true;
  };

  const runClearModelCache = async (): Promise<{ databases: number; caches: number; failed: number }> => {
    const can = await releasePipeline();
    if (!can) {
      toast.warning("A generation is running", "Wait for it to finish or cancel it before clearing the cache.");
      return { databases: 0, caches: 0, failed: 0 };
    }
    const result = await clearModelCache();
    await refresh();
    return { databases: result.deletedDatabases.length, caches: result.clearedCaches.length, failed: result.failed.length };
  };

  const onClearModel = async () => {
    setPending(null);
    setWorking(true);
    try {
      const { databases, caches, failed } = await runClearModelCache();
      if (failed > 0) {
        toast.warning("Part of the cache is still in use", `${databases + caches} removed, ${failed} blocked. Close other tabs of this site and try again.`);
      } else {
        toast.success("Model cache cleared", `Removed ${databases} model ${databases === 1 ? "database" : "databases"} and ${caches} kernel ${caches === 1 ? "cache" : "caches"}. The gallery was kept.`);
      }
    } finally {
      setWorking(false);
    }
  };

  const onClearEverything = async () => {
    setPending(null);
    setWorking(true);
    try {
      const { failed } = await runClearModelCache();
      await clearGallery();
      await refresh();
      if (failed > 0) toast.warning("Cache mostly cleared", "Some caches were still open in another tab. Close other tabs and refresh.");
      else toast.success("Everything cleared", "Gallery, model weights and kernel caches were removed from this browser.");
    } finally {
      setWorking(false);
    }
  };

  const onDeleteDatabase = async (name: string) => {
    setWorking(true);
    try {
      if (engine.loaded) {
        const can = await releasePipeline();
        if (!can) {
          toast.warning("A generation is running", "Wait for it to finish before deleting a model cache.");
          return;
        }
      }
      const result = await deleteModelDatabase(name);
      if (result === "deleted") toast.success("Cache deleted", `${name} was removed. It will be downloaded again on the next run.`);
      else if (result === "blocked") toast.warning("Cache is in use", `${name} is held open by another tab. Close other studio tabs and try again.`);
      else toast.error("Could not delete cache", name);
      await refresh();
    } finally {
      setWorking(false);
    }
  };

  const onDeleteCacheBucket = async (name: string) => {
    setWorking(true);
    try {
      const ok = await deleteCacheBucket(name);
      if (ok) toast.success("Cache bucket deleted", `${name} will be rebuilt on the next run.`);
      else toast.error("Could not delete cache bucket", name);
      await refresh();
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1120px] space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-fg">Storage &amp; cache</h1>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-fg-3">
              Model weights are cached in this browser by Diffusers.js. This page shows exactly what is stored on this origin and lets you release it without touching your gallery unless you ask.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <IconButton label="Refresh storage report" variant="secondary" size="md" onClick={() => void refresh()} disabled={loading || refreshing}>
              <RefreshCw className={cn("size-3.5", (loading || refreshing) && "animate-spin")} />
            </IconButton>
            <Button variant="secondary" size="md" icon={<Database className="size-3.5" />} loading={working} disabled={loading || working || !report} onClick={() => setPending("model")}>
              Clear model cache
            </Button>
          </div>
        </div>

        {loading || !report ? (
          <div className="flex items-center justify-center gap-2.5 rounded-xl border border-line bg-surface/40 py-24 text-[13px] text-fg-4">
            <Spinner /> Inspecting browser storage…
          </div>
        ) : (
          <>
            <section className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
              <div className="rounded-xl border border-line bg-surface/40 p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="overline">This origin</div>
                    <div className="mt-2 font-mono text-[26px] font-medium leading-none tracking-[-0.03em] tabular-nums text-fg">{formatBytes(totalUsage)}</div>
                    <div className="mt-2 text-[12.5px] text-fg-3">
                      used {quota > 0 ? <>of roughly <span className="font-mono text-fg-2">{formatBytes(quota)}</span> the browser allows this site</> : "on this device"}
                    </div>
                  </div>
                  <span className={cn("inline-flex h-7 shrink-0 items-center gap-2 rounded-lg border px-2.5 font-mono text-[10.5px]", report.persisted ? "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-300" : "border-line bg-surface text-fg-3")}>
                    {report.persisted ? <Check className="size-3" /> : <HardDrive className="size-3" />}
                    {report.persisted ? "persisted" : "best-effort"}
                  </span>
                </div>

                <div className="mt-5 flex h-2 w-full overflow-hidden rounded-full bg-white/[0.06]" role="img" aria-label="Storage usage breakdown">
                  <div className="h-full bg-fg" style={{ width: segment(galleryBytes) }} title={`Gallery ${formatBytes(galleryBytes)}`} />
                  <div className="h-full bg-[#a78bfa]" style={{ width: segment(weightsBytes) }} title={`Model weights ${formatBytes(weightsBytes)}`} />
                  <div className="h-full bg-sky-400" style={{ width: segment(cacheBytes) }} title={`Kernels ${formatBytes(cacheBytes)}`} />
                  <div className="h-full bg-white/20" style={{ width: segment(otherBytes) }} title={`Other ${formatBytes(otherBytes)}`} />
                </div>

                <div className="mt-4 grid gap-x-6 gap-y-2.5 text-[12px] sm:grid-cols-2">
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full bg-fg" />
                    <span className="text-fg-2">Gallery</span>
                    <span className="ml-auto font-mono text-[11px] tabular-nums text-fg-3">{formatBytes(galleryBytes)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full bg-[#a78bfa]" />
                    <span className="text-fg-2">Model weight cache</span>
                    <span className="ml-auto font-mono text-[11px] tabular-nums text-fg-3">{formatBytes(weightsBytes)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full bg-sky-400" />
                    <span className="text-fg-2">Kernel &amp; misc caches</span>
                    <span className="ml-auto font-mono text-[11px] tabular-nums text-fg-3">{formatBytes(cacheBytes + otherBytes)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full bg-white/20" />
                    <span className="text-fg-3">Gallery entries</span>
                    <span className="ml-auto font-mono text-[11px] tabular-nums text-fg-3">
                      {galleryLoaded ? `${galleryItems.length} ${galleryItems.length === 1 ? "result" : "results"}` : "…"}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                  <Button variant="secondary" size="sm" icon={<ShieldCheck className="size-3.5" />} onClick={() => void persist()}>
                    {report.persisted ? "Storage already persisted" : "Ask browser to persist storage"}
                  </Button>
                  <span className="text-[11.5px] leading-relaxed text-fg-4">
                    {report.persisted ? "The browser will not evict your gallery or weights automatically." : "Without persistence the browser may evict caches when disk space runs low."}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-surface/40 p-5">
                <div className="overline flex items-center gap-2">
                  <Database className="size-3.5" /> Where downloads live
                </div>
                <ul className="mt-3.5 space-y-3 text-[12px] leading-relaxed text-fg-3">
                  <li className="flex gap-2.5">
                    <span className="mt-[7px] size-1 shrink-0 rounded-full bg-[#a78bfa]" />
                    <span>
                      <span className="font-medium text-fg-2">Weights → IndexedDB.</span> Fast mode streams weights straight to WebGPU while Diffusers.js keeps a byte-range cache in a per-checkpoint database (for example <code className="font-mono text-[11px] text-fg-2">bonsai-image-v1</code> with <code className="font-mono text-[11px] text-fg-2">chunks</code> and <code className="font-mono text-[11px] text-fg-2">meta</code> stores). It can be partial; reruns reuse whatever ranges exist. Balanced / Low VRAM verifies the full selected weights there.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="mt-[7px] size-1 shrink-0 rounded-full bg-sky-400" />
                    <span>
                      <span className="font-medium text-fg-2">Compiled kernels → Cache Storage.</span> Buckets such as <code className="font-mono text-[11px] text-fg-2">huggingface-kernels</code> hold compiled compute shaders. Deleting them only costs a rebuild on the next run.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="mt-[7px] size-1 shrink-0 rounded-full bg-fg" />
                    <span>
                      <span className="font-medium text-fg-2">Gallery → IndexedDB</span> <code className="font-mono text-[11px] text-fg-2">diffusers-studio</code> — results, prompts, seeds and preferences. “Clear model cache” never touches it.
                    </span>
                  </li>
                </ul>
                <p className="mt-3.5 border-t border-line pt-3 text-[11px] leading-relaxed text-fg-4">
                  The browser's own HTTP cache (and the origin <code className="font-mono">{report.origin}</code>) can't be cleared from JavaScript; weights always come from <code className="font-mono">huggingface.co</code>.
                </p>
              </div>
            </section>

            <section>
              <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
                <div>
                  <div className="overline">What is kept on this origin</div>
                  <p className="mt-1 text-[12.5px] text-fg-4">
                    {report.databases.length} IndexedDB {report.databases.length === 1 ? "database" : "databases"} · {cacheNames.length} Cache Storage {cacheNames.length === 1 ? "bucket" : "buckets"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button variant="secondary" size="sm" icon={<Trash2 className="size-3.5" />} disabled={loading || working} onClick={() => setPending("model")}>
                    Clear model cache
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Trash2 className="size-3.5" />}
                    disabled={loading || working}
                    onClick={() => setPending("everything")}
                    className="text-red-300/80 hover:bg-red-500/10 hover:text-red-200"
                  >
                    Clear everything
                  </Button>
                </div>
              </div>

              <div className="mt-3 overflow-hidden rounded-xl border border-line bg-surface/40">
                <div className="hidden h-9 items-center gap-4 border-b border-line bg-panel/50 px-4 font-mono text-[10.5px] uppercase tracking-[0.1em] text-fg-4 sm:grid sm:grid-cols-[minmax(0,1fr)_120px_150px_96px]">
                  <span>Name</span>
                  <span>Kind</span>
                  <span>Contents</span>
                  <span className="text-right">Actions</span>
                </div>
                <div className="divide-y divide-line">
                  {(appDatabase ? [appDatabase, ...modelDatabases] : modelDatabases).map((db) => {
                    const isApp = db.app;
                    const stores = db.stores.length ? db.stores.map((s) => `${s}${typeof db.counts[s] === "number" ? ` (${db.counts[s]})` : ""}`).join(" · ") : "no stores / locked";
                    return (
                      <div key={db.name} className="flex flex-col gap-3 px-4 py-3.5 sm:grid sm:grid-cols-[minmax(0,1fr)_120px_150px_96px] sm:items-center sm:gap-4">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <code className="truncate font-mono text-[12.5px] text-fg">{db.name}</code>
                            {isApp && <span className="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-fg-3">studio</span>}
                          </div>
                          <div className="mt-1 font-mono text-[10.5px] text-fg-5">
                            IndexedDB · v{db.version ?? "?"}
                            {isApp ? ` · ${formatBytes(galleryBytes)} of results` : ""}
                          </div>
                        </div>
                        <div className="text-[12px] text-fg-3 sm:text-[12px]">
                          <span className="overline mr-2 text-fg-5 sm:hidden">Kind</span>
                          {isApp ? "Gallery & prefs" : "Model cache"}
                        </div>
                        <div className="font-mono text-[11px] leading-relaxed text-fg-4" title={stores}>
                          <span className="overline mr-2 text-fg-5 sm:hidden">Contents</span>
                          {stores}
                        </div>
                        <div className="flex items-center gap-1 sm:justify-end">
                          {isApp ? (
                            <Button variant="ghost" size="xs" icon={<ArrowUpRight className="size-3" />} onClick={() => navigateTo(paths.gallery)}>
                              Gallery
                            </Button>
                          ) : (
                            <IconButton label={`Delete cache database ${db.name}`} variant="ghost" size="sm" disabled={working || pipeline.status === "generating" || pipeline.status === "loading"} onClick={() => void onDeleteDatabase(db.name)} className="hover:bg-red-500/10 hover:text-red-300">
                              <Trash2 className="size-3.5" />
                            </IconButton>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {cacheNames.map((name) => (
                    <div key={`cache-${name}`} className="flex flex-col gap-3 px-4 py-3.5 sm:grid sm:grid-cols-[minmax(0,1fr)_120px_150px_96px] sm:items-center sm:gap-4">
                      <div className="min-w-0">
                        <code className="truncate font-mono text-[12.5px] text-fg">{name}</code>
                        <div className="mt-1 font-mono text-[10.5px] text-fg-5">Cache Storage</div>
                      </div>
                      <div className="text-[12px] text-fg-3">
                        <span className="overline mr-2 text-fg-5 sm:hidden">Kind</span>
                        Kernel cache
                      </div>
                      <div className="font-mono text-[11px] leading-relaxed text-fg-4">
                        <span className="overline mr-2 text-fg-5 sm:hidden">Contents</span>
                        compiled shaders &amp; binaries
                      </div>
                      <div className="flex items-center gap-1 sm:justify-end">
                        <IconButton label={`Delete cache bucket ${name}`} variant="ghost" size="sm" disabled={working} onClick={() => void onDeleteCacheBucket(name)} className="hover:bg-red-500/10 hover:text-red-300">
                          <Trash2 className="size-3.5" />
                        </IconButton>
                      </div>
                    </div>
                  ))}

                  {!appDatabase && modelDatabases.length === 0 && cacheNames.length === 0 && (
                    <div className="px-4 py-10 text-center text-[12.5px] text-fg-4">Nothing cached on this origin yet. Load a model and its weights will appear here.</div>
                  )}
                </div>
              </div>

              <p className="mt-3 flex items-start gap-2 px-0.5 text-[11.5px] leading-relaxed text-fg-4">
                <TriangleAlert className="mt-[2px] size-3.5 shrink-0 text-fg-5" />
                Clearing a model cache means the next generation downloads those weights again (3.9–13 GB per checkpoint). If a database is held open by another tab, close other tabs of this origin and retry. Deleting a cache while a model is loaded ejects that model first.
              </p>
            </section>
          </>
        )}
      </div>

      <Modal open={pending === "model"} onOpenChange={(open) => { if (!open) setPending(null); }} className="max-w-[440px]">
        <div className="p-5">
          <div className="flex size-9 items-center justify-center rounded-lg border border-red-400/20 bg-red-400/[0.08] text-red-300">
            <Database className="size-4" />
          </div>
          <DialogTitle className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-fg">Clear model cache?</DialogTitle>
          <DialogDescription className="mt-1.5 text-[13px] leading-relaxed text-fg-3">
            Removes {modelDatabases.length} weight {modelDatabases.length === 1 ? "database" : "databases"}
            {modelDatabases.length > 0 ? ` (${modelDatabases.map((db) => db.name).join(", ")})` : ""} and {cacheNames.length} kernel {cacheNames.length === 1 ? "bucket" : "buckets"}, freeing roughly{" "}
            <span className="font-mono text-fg-2">{formatBytes(weightsBytes + cacheBytes + otherBytes)}</span>. Your gallery ({galleryItems.length} {galleryItems.length === 1 ? "result" : "results"}, {formatBytes(galleryBytes)}) stays.
          </DialogDescription>
          {loadedModel && (
            <p className="mt-3 rounded-lg border border-amber-400/15 bg-amber-400/[0.05] px-3 py-2 text-[11.5px] leading-relaxed text-amber-100/85">
              The loaded model <span className="font-medium">{loadedModel.name}</span> will be ejected first so Diffusers.js releases its database.
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button variant="danger" size="md" icon={<Trash2 className="size-3.5" />} onClick={() => void onClearModel()}>
              Clear model cache
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={pending === "everything"} onOpenChange={(open) => { if (!open) setPending(null); }} className="max-w-[440px]">
        <div className="p-5">
          <div className="flex size-9 items-center justify-center rounded-lg border border-red-400/20 bg-red-400/[0.08] text-red-300">
            <Trash2 className="size-4" />
          </div>
          <DialogTitle className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-fg">Clear gallery and every cache?</DialogTitle>
          <DialogDescription className="mt-1.5 text-[13px] leading-relaxed text-fg-3">
            Permanently deletes all {galleryItems.length} gallery {galleryItems.length === 1 ? "result" : "results"} ({formatBytes(galleryBytes)}), every model weight database and all kernel caches — about{" "}
            <span className="font-mono text-fg-2">{formatBytes(totalUsage)}</span> in total. Prompts and recipes stored in the gallery are lost.
            {loadedModel ? ` ${loadedModel.name} will be ejected first.` : ""}
          </DialogDescription>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" size="md" onClick={() => setPending(null)}>
              Keep everything
            </Button>
            <Button variant="danger" size="md" icon={<Trash2 className="size-3.5" />} onClick={() => void onClearEverything()}>
              Delete everything
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
