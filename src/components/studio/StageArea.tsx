import { useEffect, useRef } from "react";
import { Check, GalleryHorizontalEnd } from "lucide-react";
import { TASKS } from "../../engine/catalog";
import { DIFFUSERS_URL } from "../../lib/theme";
import { useStudioStore } from "../../store/studio";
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
      <div className="mx-auto flex min-h-full w-full max-w-[1160px] flex-1 flex-col gap-4 px-3 pb-5 pt-4 sm:px-5 sm:pb-6 sm:pt-5 lg:px-8 lg:py-7">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-mist-500">Canvas</span>
            {generating ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--accent-from)_35%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_10%,transparent)] px-2.5 py-0.5 text-[11px] font-medium text-mist-100">
                <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent-from)]" />
                {generating.phase === "loading" ? "Loading model" : generating.phase === "saving" ? "Saving" : "Generating"}
              </span>
            ) : result ? (
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-mist-500">
                <Check className="size-3.5 text-emerald-300" /> Latest result · saved to gallery
              </span>
            ) : (
              <span className="text-[11.5px] text-mist-500">Nothing generated yet</span>
            )}
          </div>
          {result && !generating && (
            <button
              type="button"
              onClick={() => setView("gallery")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium text-mist-400 transition hover:bg-white/[0.05] hover:text-white"
            >
              <GalleryHorizontalEnd className="size-3.5" /> Open gallery
            </button>
          )}
        </div>

        {generating ? <GeneratingOverlay /> : result ? <ResultStage key={result.id} item={result} /> : <EmptyState />}

        <p className="px-1 text-center text-[11px] leading-relaxed text-mist-600">
          {meta.title} runs locally through{" "}
          <a href={DIFFUSERS_URL} target="_blank" rel="noreferrer" className="text-mist-400 underline decoration-white/15 underline-offset-2 transition hover:text-mist-100">
            Diffusers.js
          </a>{" "}
          on WebGPU · prompts and outputs never leave this device.
        </p>
      </div>
    </section>
  );
}
