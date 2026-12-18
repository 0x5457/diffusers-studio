import { Boxes, ChevronRight, Cpu, GalleryHorizontalEnd } from "lucide-react";
import { findModel, TASKS } from "../../engine/catalog";
import { gpuHeadline } from "../../engine/gpu";
import { cn } from "../../lib/cn";
import { REPO_URL } from "../../lib/theme";
import { useGalleryStore } from "../../store/gallery";
import { useStudioStore } from "../../store/studio";
import { GitHubIcon, LogoMark } from "../ui/icons";
import { Spinner } from "../ui/primitives";

function PipelinePill() {
  const pipeline = useStudioStore((s) => s.pipeline);
  const setView = useStudioStore((s) => s.setView);
  const modelId = pipeline.loaded?.modelId ?? pipeline.loading?.modelId;
  const model = modelId ? findModel(modelId) : undefined;
  const pct = pipeline.load?.fraction;
  let label = "No model loaded";
  let dot = <span className="size-1.5 rounded-full bg-mist-500" />;
  if (pipeline.status === "loading") {
    label = `Loading ${model?.name ?? "model"}${pct != null ? ` · ${Math.round(pct * 100)}%` : "…"}`;
    dot = <Spinner className="size-3 text-amber-300" />;
  } else if (pipeline.status === "generating") {
    label = `${model?.name ?? "Model"} · generating`;
    dot = <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent-from)]" />;
  } else if (pipeline.status === "ready") {
    label = `${model?.name ?? "Model"} · loaded`;
    dot = <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />;
  }
  return (
    <button
      type="button"
      onClick={() => setView("models")}
      title="Open Models & vault"
      className={cn(
        "flex h-9 max-w-[190px] items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.035] px-3 text-xs text-mist-200 transition hover:border-white/[0.16] hover:bg-white/[0.06] sm:max-w-[280px]",
        pipeline.status === "generating" && "border-[color-mix(in_srgb,var(--accent-from)_35%,transparent)]",
      )}
    >
      {dot}
      <span className="truncate">{label}</span>
    </button>
  );
}

export function Topbar() {
  const view = useStudioStore((s) => s.view);
  const activeTask = useStudioStore((s) => s.activeTask);
  const gpu = useStudioStore((s) => s.gpu);
  const setView = useStudioStore((s) => s.setView);
  const galleryCount = useGalleryStore((s) => s.items.length);

  const title = view === "studio" ? TASKS[activeTask].title : view === "gallery" ? "Gallery" : "Models & vault";
  const crumb = view === "studio" ? "Studio" : "Library";

  return (
    <header className="relative z-20 flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.06] bg-ink-950/50 px-3 backdrop-blur-xl sm:px-5 lg:px-7">
      <button type="button" onClick={() => setView("studio")} className="flex shrink-0 items-center gap-2.5 lg:hidden" aria-label="Diffusers Studio home">
        <LogoMark className="size-8" idSuffix="top" />
        <span className="hidden font-display text-[15px] font-semibold tracking-tight text-white min-[420px]:block">Diffusers Studio</span>
      </button>

      <div className="hidden min-w-0 flex-col lg:flex">
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-mist-500">
          <span>{crumb}</span>
          <ChevronRight className="size-3 text-mist-600" />
          <span className="text-mist-300">{title}</span>
        </div>
        <h1 className="truncate font-display text-[18px] font-semibold leading-tight tracking-tight text-white">{title}</h1>
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <div className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-mist-300 xl:flex" title={gpu?.reason ?? "WebGPU adapter in use"}>
          <Cpu className="size-3.5 text-mist-400" />
          <span className="max-w-[220px] truncate">{gpuHeadline(gpu)}</span>
        </div>
        <PipelinePill />
        <button
          type="button"
          onClick={() => setView("gallery")}
          className="relative flex size-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.035] text-mist-300 transition hover:bg-white/[0.07] hover:text-white lg:hidden"
          aria-label={`Open gallery (${galleryCount})`}
        >
          <GalleryHorizontalEnd className="size-4" />
          {galleryCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full accent-bg px-1 font-mono text-[9px] font-bold text-white">{galleryCount > 99 ? "99+" : galleryCount}</span>}
        </button>
        <button
          type="button"
          onClick={() => setView("models")}
          className="flex size-9 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.035] text-mist-300 transition hover:bg-white/[0.07] hover:text-white lg:hidden"
          aria-label="Open models"
        >
          <Boxes className="size-4" />
        </button>
        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="hidden h-9 items-center gap-2 rounded-full border border-white/[0.09] bg-white/[0.04] px-3.5 text-xs font-medium text-mist-200 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white sm:flex"
        >
          <GitHubIcon className="size-4" />
          <span className="hidden md:inline">Star on GitHub</span>
        </a>
      </div>
    </header>
  );
}
