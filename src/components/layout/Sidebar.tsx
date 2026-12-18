import { Boxes, Database, Gauge, LayoutGrid, Power, Search } from "lucide-react";
import { findModel, TASK_ORDER, TASKS } from "../../engine/catalog";
import { gpuHeadline } from "../../engine/gpu";
import { cn } from "../../lib/cn";
import { DIFFUSERS_URL, REPO_URL, themeVars } from "../../lib/theme";
import { useCommandStore } from "../../store/command";
import { useGalleryStore } from "../../store/gallery";
import { useStudioStore } from "../../store/studio";
import { LogoMark, TASK_ICONS } from "../ui/icons";
import { Kbd } from "../ui/primitives";
import { Tip } from "../ui/tooltip";

function NavSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="pt-4 first:pt-2">
      <div className="px-2 pb-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-fg-4">{label}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

export function Sidebar() {
  const view = useStudioStore((s) => s.view);
  const activeTask = useStudioStore((s) => s.activeTask);
  const openTask = useStudioStore((s) => s.openTask);
  const setView = useStudioStore((s) => s.setView);
  const gpu = useStudioStore((s) => s.gpu);
  const pipeline = useStudioStore((s) => s.pipeline);
  const disposeLoaded = useStudioStore((s) => s.disposeLoaded);
  const galleryCount = useGalleryStore((s) => s.items.length);
  const toggleCommand = useCommandStore((s) => s.toggle);
  const loadedModel = pipeline.loaded ? findModel(pipeline.loaded.modelId) : undefined;
  const busy = pipeline.status === "loading" || pipeline.status === "generating";
  const gpuOk = Boolean(gpu?.webgpu && gpu.adapterAvailable && !gpu.isFallback);

  const libraryItem = (id: "gallery" | "models" | "storage" | "benchmarks", label: string, icon: React.ReactNode, trailing?: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setView(id)}
      aria-current={view === id ? "page" : undefined}
      className={cn(
        "flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors duration-150",
        view === id ? "bg-white/[0.07] font-medium text-fg" : "text-fg-2 hover:bg-white/[0.04] hover:text-fg",
      )}
    >
      <span className={cn("flex size-4 items-center justify-center", view === id ? "text-fg" : "text-fg-3")}>{icon}</span>
      <span className="flex-1 truncate text-left">{label}</span>
      {trailing}
    </button>
  );

  return (
    <aside className="relative z-20 hidden h-full w-[236px] shrink-0 flex-col border-r border-line bg-panel lg:flex">
      <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-line px-3.5">
        <LogoMark />
        <div className="min-w-0 flex-1 leading-none">
          <div className="truncate text-[13px] font-semibold tracking-[-0.01em] text-fg">Diffusers Studio</div>
          <div className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-fg-4">Local · WebGPU</div>
        </div>
      </div>

      <div className="px-3 pt-3">
        <button
          type="button"
          onClick={toggleCommand}
          className="flex h-8 w-full items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-[12.5px] text-fg-4 transition-colors hover:border-line-strong hover:text-fg-2"
        >
          <Search className="size-3.5" />
          <span className="flex-1 text-left">Jump to…</span>
          <span className="flex items-center gap-0.5">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
        <NavSection label="Create">
          {TASK_ORDER.map((task) => {
            const meta = TASKS[task];
            const Icon = TASK_ICONS[task];
            const active = view === "studio" && activeTask === task;
            const isLoadedHere = loadedModel?.task === task;
            return (
              <button
                key={task}
                type="button"
                onClick={() => openTask(task)}
                aria-current={active ? "page" : undefined}
                style={themeVars(meta.theme)}
                className={cn(
                  "group flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition-colors duration-150",
                  active ? "bg-white/[0.07] font-medium text-fg" : "text-fg-2 hover:bg-white/[0.04] hover:text-fg",
                )}
              >
                <span className="flex size-4 items-center justify-center" style={{ color: active ? `rgb(${meta.theme.rgb})` : undefined }}>
                  <Icon className={cn("size-4", !active && "text-fg-3 group-hover:text-fg-2")} strokeWidth={1.9} />
                </span>
                <span className="flex-1 truncate text-left">{meta.label}</span>
                {isLoadedHere && <Tip label="A model for this task is loaded on the GPU"><span className="size-1.5 rounded-full bg-emerald-400" /></Tip>}
                {!active && !isLoadedHere && <span className="hidden font-mono text-[10.5px] text-fg-5 group-hover:inline">{meta.navHint.split(" ")[0]}</span>}
              </button>
            );
          })}
        </NavSection>

        <NavSection label="Library">
          {libraryItem("gallery", "Gallery", <LayoutGrid className="size-4" strokeWidth={1.9} />, galleryCount > 0 ? <span className="font-mono text-[11px] tabular-nums text-fg-4">{galleryCount}</span> : null)}
          {libraryItem("models", "Models & vault", <Boxes className="size-4" strokeWidth={1.9} />, pipeline.status === "ready" ? <span className="size-1.5 rounded-full bg-emerald-400" /> : null)}
          {libraryItem("benchmarks", "Benchmarks & examples", <Gauge className="size-4" strokeWidth={1.9} />)}
          {libraryItem("storage", "Storage & cache", <Database className="size-4" strokeWidth={1.9} />)}
        </NavSection>
      </nav>

      <div className="shrink-0 space-y-3 border-t border-line p-3">
        <div className="space-y-2">
          <div className="flex items-center gap-2 px-1">
            <span className={cn("size-1.5 shrink-0 rounded-full", gpuOk ? "bg-emerald-400" : "bg-red-400")} />
            <span className="min-w-0 flex-1 truncate text-[12px] text-fg-2" title={gpuHeadline(gpu)}>
              {gpuHeadline(gpu)}
            </span>
            {gpu?.shaderF16 && <span className="font-mono text-[10px] text-fg-4">shader-f16</span>}
          </div>
          {loadedModel && (
            <div className="flex h-8 items-center gap-2 rounded-lg border border-line bg-surface pl-2.5 pr-1">
              <span className="size-1.5 shrink-0 rounded-full" style={{ background: `rgb(${TASKS[loadedModel.task].theme.rgb})` }} />
              <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{loadedModel.name}</span>
              {pipeline.status === "generating" && <span className="font-mono text-[10px] text-fg-4">busy</span>}
              <Tip label="Eject model and free GPU memory" side="top">
                <button
                  type="button"
                  aria-label="Eject loaded model"
                  disabled={busy}
                  onClick={() => void disposeLoaded()}
                  className="flex size-6 items-center justify-center rounded-md text-fg-4 transition-colors hover:bg-white/[0.07] hover:text-fg disabled:opacity-40"
                >
                  <Power className="size-3.5" />
                </button>
              </Tip>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between px-1 font-mono text-[10.5px] text-fg-4">
          <a href={DIFFUSERS_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-fg-2">
            Diffusers.js ↗
          </a>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="transition-colors hover:text-fg-2">
            Source ↗
          </a>
        </div>
      </div>
    </aside>
  );
}
