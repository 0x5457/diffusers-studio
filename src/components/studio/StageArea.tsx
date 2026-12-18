import { useEffect, useRef } from "react";
import { Check, GalleryHorizontalEnd } from "lucide-react";
import { TASKS } from "../../engine/catalog";
import { DIFFUSERS_URL } from "../../lib/theme";
import { useStudioStore } from "../../store/studio";
import { Button } from "../ui/button";
import { EmptyState } from "./EmptyState";
import { GeneratingOverlay } from "./GeneratingOverlay";
import { ResultStage } from "./ResultStage";

export function StageArea() {
  const activeTask = useStudioStore((s) => s.activeTask);
  const generating = useStudioStore((s) => s.generating);
  const result = useStudioStore((s) => s.resultsByTask[s.activeTask]);
  const setView = useStudioStore((s) => s.setView);
  const meta = TASKS[activeTask];
  const scrollRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeTask]);

  return (
    <section ref={scrollRef} className="relative flex min-w-0 flex-1 flex-col lg:min-h-0 lg:overflow-y-auto" aria-label="Canvas">
      <div className="mx-auto flex min-h-full w-full max-w-[1140px] flex-1 flex-col gap-3.5 px-3 pb-5 pt-3.5 sm:px-5 sm:pb-6 sm:pt-4 lg:px-8 lg:py-6">
        <div className="flex h-7 items-center justify-between gap-2 px-0.5">
          <div className="flex min-w-0 items-center gap-2.5 font-mono text-[10.5px] uppercase tracking-[0.1em] text-fg-4">
            <span>Canvas</span>
            <span className="text-fg-5">/</span>
            {generating ? (
              <span className="inline-flex items-center gap-1.5 text-fg-2">
                <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
                {generating.phase === "loading" ? "Loading model" : generating.phase === "saving" ? "Saving" : "Generating"}
              </span>
            ) : result ? (
              <span className="inline-flex items-center gap-1.5 text-fg-3">
                <Check className="size-3 text-emerald-400" strokeWidth={2.4} /> Saved to library
              </span>
            ) : (
              <span className="text-fg-4">Idle</span>
            )}
          </div>
          {result && !generating ? (
            <Button variant="ghost" size="xs" icon={<GalleryHorizontalEnd className="size-3.5" />} onClick={() => setView("gallery")}>
              Open library
            </Button>
          ) : (
            <span className="hidden font-mono text-[10.5px] text-fg-5 sm:inline">{meta.label} · local inference</span>
          )}
        </div>

        {generating ? <GeneratingOverlay /> : result ? <ResultStage key={result.id} item={result} /> : <EmptyState />}

        <p className="px-1 text-center font-mono text-[10.5px] text-fg-5">
          runs locally on WebGPU ·{" "}
          <a href={DIFFUSERS_URL} target="_blank" rel="noreferrer" className="underline decoration-white/10 underline-offset-2 transition-colors hover:text-fg-3 hover:decoration-white/30">
            Diffusers.js
          </a>{" "}
          0.0.1-preview.2 · nothing leaves this device
        </p>
      </div>
    </section>
  );
}
