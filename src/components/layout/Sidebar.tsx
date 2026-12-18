import { Boxes, Clapperboard, Expand, GalleryHorizontalEnd, Image as ImageIcon, Music2, Power, Sparkles, WandSparkles } from "lucide-react";
import { findModel, TASK_ORDER, TASKS } from "../../engine/catalog";
import { gpuHeadline } from "../../engine/gpu";
import type { TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { DIFFUSERS_URL, themeVars } from "../../lib/theme";
import { useGalleryStore } from "../../store/gallery";
import { useStudioStore } from "../../store/studio";
import { LogoMark } from "../ui/icons";

const TASK_ICONS: Record<TaskId, typeof ImageIcon> = {
  image: ImageIcon,
  edit: WandSparkles,
  upscale: Expand,
  video: Clapperboard,
  music: Music2,
};

export function Sidebar() {
  const view = useStudioStore((s) => s.view);
  const activeTask = useStudioStore((s) => s.activeTask);
  const openTask = useStudioStore((s) => s.openTask);
  const setView = useStudioStore((s) => s.setView);
  const gpu = useStudioStore((s) => s.gpu);
  const pipeline = useStudioStore((s) => s.pipeline);
  const disposeLoaded = useStudioStore((s) => s.disposeLoaded);
  const galleryCount = useGalleryStore((s) => s.items.length);
  const loadedModel = pipeline.loaded ? findModel(pipeline.loaded.modelId) : undefined;
  const busy = pipeline.status === "loading" || pipeline.status === "generating";
  const gpuOk = Boolean(gpu?.webgpu && gpu.adapterAvailable);

  return (
    <aside className="relative z-20 hidden h-full w-[252px] shrink-0 flex-col border-r border-white/[0.06] bg-ink-925/80 backdrop-blur-2xl lg:flex">
      <div className="px-5 pb-3 pt-5">
        <button type="button" onClick={() => setView("studio")} className="group flex items-center gap-3 text-left">
          <LogoMark className="size-10 shrink-0 transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3" idSuffix="side" />
          <span className="block">
            <span className="flex items-center gap-1.5 font-display text-[17px] font-semibold leading-none tracking-tight text-white">
              Diffusers
              <span className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-mist-300">Studio</span>
            </span>
            <span className="mt-1.5 block text-[11px] text-mist-500">Local generative AI · WebGPU</span>
          </span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <div className="px-2.5 pb-2 pt-3 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist-600">Create</div>
        <div className="space-y-1">
          {TASK_ORDER.map((task) => {
            const meta = TASKS[task];
            const Icon = TASK_ICONS[task];
            const active = view === "studio" && activeTask === task;
            const isLoadedHere = pipeline.loaded && findModel(pipeline.loaded.modelId)?.task === task;
            return (
              <button
                key={task}
                type="button"
                onClick={() => openTask(task)}
                style={themeVars(meta.theme)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group relative flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all duration-200",
                  active ? "bg-white/[0.065] text-white ring-1 ring-white/[0.08]" : "text-mist-300 hover:bg-white/[0.04] hover:text-white",
                )}
              >
                {active && <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full accent-bg" />}
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border transition-all duration-200",
                    active
                      ? "accent-bg border-transparent shadow-[0_8px_20px_-8px_var(--accent-from)]"
                      : "border-white/[0.07] bg-white/[0.03] text-mist-300 group-hover:scale-105 group-hover:text-white",
                  )}
                  style={active ? { color: meta.theme.fg } : undefined}
                >
                  <Icon className="size-4" strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-[13.5px] font-medium leading-tight">
                    {meta.label}
                    {isLoadedHere && <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" title="A model for this task is loaded on the GPU" />}
                  </span>
                  <span className="mt-0.5 block truncate text-[11.5px] text-mist-500">{meta.navHint}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="px-2.5 pb-2 pt-6 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist-600">Library</div>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setView("gallery")}
            className={cn(
              "group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all duration-200",
              view === "gallery" ? "bg-white/[0.065] text-white ring-1 ring-white/[0.08]" : "text-mist-300 hover:bg-white/[0.04] hover:text-white",
            )}
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg border transition",
                view === "gallery" ? "border-transparent accent-bg text-white" : "border-white/[0.07] bg-white/[0.03] text-mist-300 group-hover:text-white",
              )}
            >
              <GalleryHorizontalEnd className="size-4" />
            </span>
            <span className="flex-1 text-[13.5px] font-medium">Gallery</span>
            <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10.5px] tabular-nums text-mist-400">{galleryCount}</span>
          </button>
          <button
            type="button"
            onClick={() => setView("models")}
            className={cn(
              "group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all duration-200",
              view === "models" ? "bg-white/[0.065] text-white ring-1 ring-white/[0.08]" : "text-mist-300 hover:bg-white/[0.04] hover:text-white",
            )}
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg border transition",
                view === "models" ? "border-transparent accent-bg text-white" : "border-white/[0.07] bg-white/[0.03] text-mist-300 group-hover:text-white",
              )}
            >
              <Boxes className="size-4" />
            </span>
            <span className="flex-1 text-[13.5px] font-medium">Models &amp; vault</span>
            {pipeline.status === "ready" && <span className="size-1.5 rounded-full bg-emerald-400" />}
          </button>
        </div>
      </nav>

      <div className="space-y-3 border-t border-white/[0.06] p-3">
        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3">
          <div className="flex items-center gap-2">
            <span className="relative flex size-2">
              <span className={cn("absolute inline-flex size-full rounded-full opacity-70", gpuOk ? "animate-ping-slow bg-emerald-400" : "bg-rose-400")} />
              <span className={cn("relative inline-flex size-2 rounded-full", gpuOk ? "bg-emerald-400" : "bg-rose-400")} />
            </span>
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-mist-500">Your GPU</span>
            {gpu?.shaderF16 && <span className="ml-auto rounded-md border border-white/[0.07] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9.5px] text-mist-300">shader-f16</span>}
          </div>
          <div className="mt-2 truncate text-[13px] font-medium text-mist-100" title={gpuHeadline(gpu)}>
            {gpuHeadline(gpu)}
          </div>
          <div className="mt-0.5 text-[11.5px] text-mist-500">{gpuOk ? "WebGPU ready — runs on this device" : "WebGPU not available"}</div>

          {loadedModel && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/[0.07] bg-black/30 px-2.5 py-2 animate-pop">
              <Sparkles className="size-3.5 shrink-0 text-emerald-300" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[12px] font-medium text-mist-100">{loadedModel.name}</div>
                <div className="text-[10.5px] text-emerald-300/90">{pipeline.status === "generating" ? "Generating…" : "In GPU memory"}</div>
              </div>
              <button
                type="button"
                title="Eject model and free GPU memory"
                aria-label="Eject loaded model"
                disabled={busy}
                onClick={() => void disposeLoaded()}
                className="flex size-7 shrink-0 items-center justify-center rounded-lg text-mist-400 transition hover:bg-white/[0.08] hover:text-white disabled:opacity-40"
              >
                <Power className="size-3.5" />
              </button>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between px-1.5 text-[11px] text-mist-500">
          <a href={DIFFUSERS_URL} target="_blank" rel="noreferrer" className="transition hover:text-mist-200">
            Diffusers.js ↗
          </a>
          <span className="font-mono">v1.0</span>
        </div>
      </div>
    </aside>
  );
}
