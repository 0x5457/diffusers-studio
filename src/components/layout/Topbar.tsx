import { ChevronRight, Search } from "lucide-react";
import { findModel, TASKS } from "../../engine/catalog";
import { cn } from "../../lib/cn";
import { REPO_URL } from "../../lib/theme";
import { useCommandStore } from "../../store/command";
import { useStudioStore } from "../../store/studio";
import { GitHubIcon, LogoMark } from "../ui/icons";
import { IconButton, Spinner } from "../ui/button";
import { Kbd } from "../ui/primitives";

function PipelinePill() {
  const pipeline = useStudioStore((s) => s.pipeline);
  const setView = useStudioStore((s) => s.setView);
  const modelId = pipeline.loaded?.modelId ?? pipeline.loading?.modelId;
  const model = modelId ? findModel(modelId) : undefined;
  const pct = pipeline.load?.fraction;
  let label = "No model loaded";
  let indicator = <span className="size-1.5 rounded-full bg-fg-5" />;
  if (pipeline.status === "loading") {
    label = `Loading ${model?.name ?? "model"}${pct != null ? ` · ${Math.round(pct * 100)}%` : "…"}`;
    indicator = <Spinner className="size-3 text-amber-300" />;
  } else if (pipeline.status === "generating") {
    label = `${model?.name ?? "Model"} · generating`;
    indicator = <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" />;
  } else if (pipeline.status === "ready") {
    label = `${model?.name ?? "Model"} · ready`;
    indicator = <span className="size-1.5 rounded-full bg-emerald-400" />;
  }
  return (
    <button
      type="button"
      onClick={() => setView("models")}
      title="Open Models & vault"
      className="inline-flex h-7 max-w-[150px] items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-[12px] text-fg-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg sm:max-w-[260px]"
    >
      {indicator}
      <span className="truncate">{label}</span>
    </button>
  );
}

export function Topbar() {
  const view = useStudioStore((s) => s.view);
  const activeTask = useStudioStore((s) => s.activeTask);
  const setView = useStudioStore((s) => s.setView);
  const toggleCommand = useCommandStore((s) => s.toggle);

  const titles: Record<typeof view, { section: string; title: string }> = {
    studio: { section: "Create", title: TASKS[activeTask].title },
    gallery: { section: "Library", title: "Gallery" },
    models: { section: "Library", title: "Models & vault" },
    benchmarks: { section: "Library", title: "Benchmarks & examples" },
    storage: { section: "Library", title: "Storage & cache" },
    notfound: { section: "Not found", title: "404" },
  };
  const { section, title } = titles[view];

  return (
    <header className="relative z-20 flex h-12 shrink-0 items-center gap-3 border-b border-line bg-bg/85 px-3 backdrop-blur-xl sm:px-4 lg:px-5">
      <button type="button" onClick={() => setView("studio")} className="flex shrink-0 items-center gap-2 lg:hidden" aria-label="Diffusers Studio home">
        <LogoMark className="size-6" />
        <span className="hidden text-[13px] font-semibold tracking-[-0.01em] text-fg min-[400px]:block">Diffusers Studio</span>
      </button>

      <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-[13px] lg:flex">
        <span className="text-fg-3">{section}</span>
        <ChevronRight className="size-3.5 text-fg-5" />
        <span className="truncate font-medium text-fg">{title}</span>
      </nav>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={toggleCommand}
          className="flex h-7 items-center gap-1.5 rounded-lg border border-line bg-surface px-2 text-[12px] text-fg-4 transition-colors hover:border-line-strong hover:text-fg-2 lg:hidden"
          aria-label="Open command menu"
        >
          <Search className="size-3.5" />
          <span className="hidden min-[480px]:inline">Jump to…</span>
          <Kbd className="hidden min-[480px]:inline-flex">⌘K</Kbd>
        </button>
        <PipelinePill />
        <span className="mx-0.5 hidden h-4 w-px bg-line sm:block" />
        <IconButton
          label="Source on GitHub"
          variant="ghost"
          size="sm"
          side="bottom"
          className={cn("hidden sm:inline-flex")}
          onClick={() => window.open(REPO_URL, "_blank", "noopener")}
        >
          <GitHubIcon className="size-4" />
        </IconButton>
      </div>
    </header>
  );
}
