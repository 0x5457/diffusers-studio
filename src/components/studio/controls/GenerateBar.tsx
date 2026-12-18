import { useMemo, type ReactNode } from "react";
import { ArrowUpRight, Square, TriangleAlert } from "lucide-react";
import { findModel, getModel, resolveSizeGb, sessionKey, TASKS } from "../../../engine/catalog";
import { buildRequest, descriptorForTask, type BuiltRequest } from "../../../engine/forms";
import { timingHintFor } from "../../../data/benchmarks";
import { cn } from "../../../lib/cn";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Spinner } from "../../ui/button";
import { Kbd } from "../../ui/primitives";

function requestSummary(request: BuiltRequest): string {
  const p = request.params;
  const size = typeof p.width === "number" && typeof p.height === "number" ? `${p.width}×${p.height}` : null;
  if (request.task === "upscale") return `${size ?? "output"} · ${String(p.scale)}× · c${String(p.creativity)}`;
  if (request.task === "video") return `${size} · ${String(p.frames)} f · ${String(p.steps)} steps`;
  if (request.task === "music") return `${String(p.duration)} s · ${String(p.steps)} steps`;
  const guidance = Number(p.guidance ?? 1);
  return `${size} · ${String(p.steps)} ${Number(p.steps) === 1 ? "step" : "steps"}${guidance > 1 ? ` · cfg ${guidance}` : ""}`;
}

export function GenerateBar() {
  const forms = useFormsState();
  const activeTask = useStudioStore((s) => s.activeTask);
  const generating = useStudioStore((s) => s.generating);
  const status = useStudioStore((s) => s.pipeline.status);
  const loaded = useStudioStore((s) => s.pipeline.loaded);
  const gpu = useStudioStore((s) => s.gpu);
  const gpuChecked = useStudioStore((s) => s.gpuChecked);
  const generate = useStudioStore((s) => s.generate);
  const loadOnly = useStudioStore((s) => s.loadOnly);
  const cancel = useStudioStore((s) => s.cancel);

  const meta = TASKS[activeTask];
  const model = getModel(forms.modelByTask[activeTask]);
  const descriptor = descriptorForTask(forms, activeTask);
  const key = sessionKey(descriptor);
  const loadedForCurrent = loaded?.sessionKey === key;
  const loadedModel = loaded ? findModel(loaded.modelId) : undefined;
  const built = useMemo(() => buildRequest(forms, activeTask), [forms, activeTask]);
  const sizeGb = resolveSizeGb(model, descriptor.ggufFile);
  const gpuUsable = Boolean(gpu?.webgpu && gpu.adapterAvailable);
  const hint = timingHintFor(model.id);
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  const LARGE = "flex h-10 w-full items-center justify-center gap-2 rounded-[10px] text-[13.5px] font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-40";
  const kbdClass = "border-black/10 bg-black/[0.06] text-[#0a0b0d]/60";

  let button: ReactNode;
  if (generating) {
    if (generating.phase === "saving") {
      button = (
        <button type="button" disabled className={cn(LARGE, "border border-line bg-surface text-fg-2")}>
          <Spinner /> Saving to library…
        </button>
      );
    } else {
      const stepInfo = generating.phase === "running" && generating.step !== null && generating.totalSteps ? ` · ${generating.step}/${generating.totalSteps}` : "";
      const pct = generating.phase === "running" && generating.percent !== null ? ` · ${Math.round(generating.percent * 100)}%` : "";
      button = (
        <button
          type="button"
          onClick={cancel}
          className={cn(LARGE, "relative border border-red-500/25 bg-red-500/[0.08] text-red-200 hover:bg-red-500/[0.14]")}
        >
          <Square className="size-3 fill-current" />
          {generating.phase === "loading" ? "Cancel loading" : `Stop generating${stepInfo}${pct}`}
          <span className="absolute right-3 top-1/2 hidden -translate-y-1/2 sm:block">
            <Kbd>Esc</Kbd>
          </span>
        </button>
      );
    }
  } else if (!gpuChecked) {
    button = (
      <button type="button" disabled className={cn(LARGE, "border border-line bg-surface text-fg-3")}>
        <Spinner /> Checking your GPU…
      </button>
    );
  } else if (!gpuUsable) {
    button = (
      <button type="button" disabled className={cn(LARGE, "border border-line bg-surface text-fg-3")}>
        <TriangleAlert className="size-4 text-amber-300" /> WebGPU required to generate
      </button>
    );
  } else {
    button = (
      <button
        type="button"
        onClick={generate}
        disabled={!built.ok}
        className={cn(
          LARGE,
          "relative bg-fg font-[560] text-[#0a0b0d] shadow-[0_1px_0_rgba(255,255,255,0.35)_inset,0_10px_24px_-12px_rgba(0,0,0,0.9)] hover:bg-[#e7e8ea]",
        )}
      >
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
          <path d="M12 2.2c.85 4.8 3.8 7.75 8.6 8.6v2.4c-4.8.85-7.75 3.8-8.6 8.6h-2.4c-.85-4.8-3.8-7.75-8.6-8.6v-2.4c4.8-.85 7.75-3.8 8.6-8.6h2.4Z" />
        </svg>
        <span>{loadedForCurrent ? meta.action : "Load & generate"}</span>
        <span className="absolute right-3 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 sm:flex">
          <Kbd className={kbdClass}>{isMac ? "⌘" : "Ctrl"}</Kbd>
          <Kbd className={kbdClass}>↵</Kbd>
        </span>
      </button>
    );
  }

  return (
    <div className="shrink-0 border-t border-line bg-panel px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5 sm:px-5 lg:pb-4">
      <div className="space-y-2.5">
        {button}

        {generating ? (
          <p className="text-center text-[11.5px] leading-relaxed text-fg-4">
            {generating.phase === "loading"
              ? "Weights stream from huggingface.co and are cached for next time. Keep this tab open."
              : generating.phase === "saving"
                ? "Writing the result to your local library."
                : `${generating.notice ?? generating.stageLabel} · ${model.name}`}
          </p>
        ) : !gpuChecked ? (
          <p className="text-center text-[11.5px] text-fg-4">Probing for a WebGPU adapter…</p>
        ) : !gpuUsable ? (
          <p className="text-left text-[11.5px] leading-relaxed text-amber-200/80">{gpu?.reason ?? "Open this page in a desktop browser with WebGPU (Chrome or Edge)."}</p>
        ) : !built.ok ? (
          <p className="flex items-start justify-center gap-1.5 text-center text-[11.5px] leading-relaxed text-fg-4">
            <ArrowUpRight className="mt-[2px] size-3.5 shrink-0 text-fg-5" />
            <span>{built.error}</span>
          </p>
        ) : loadedForCurrent ? (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11.5px] text-fg-4">
            <span className="inline-flex items-center gap-1.5 text-fg-2">
              <span className="size-1.5 rounded-full bg-emerald-400" /> Model ready
            </span>
            <span className="text-fg-5">·</span>
            <span className="font-mono text-[11px] text-fg-3">{requestSummary(built.request)}</span>
            {hint && (
              <>
                <span className="text-fg-5">·</span>
                <span className="font-mono text-[11px] text-fg-4" title={hint.detail}>
                  measured {hint.label}
                </span>
              </>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center text-[11.5px] text-fg-4">
              {loadedModel ? (
                <span>
                  Replaces <span className="text-fg-2">{loadedModel.name}</span> with {model.name}
                </span>
              ) : (
                <span>
                  First run downloads <span className="font-mono text-[11px] text-fg-2">≈ {sizeGb.toFixed(1)} GB</span>
                </span>
              )}
              <span className="text-fg-5">·</span>
              <span className="font-mono text-[11px] text-fg-3">{requestSummary(built.request)}</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11.5px]">
              <button
                type="button"
                onClick={() => void loadOnly()}
                disabled={status === "loading"}
                className="font-medium text-fg-3 underline decoration-white/15 underline-offset-[3px] transition-colors hover:text-fg hover:decoration-white/50 disabled:opacity-40"
              >
                Load weights only
              </button>
              {hint && (
                <span className="font-mono text-[10.5px] text-fg-4" title={hint.detail}>
                  · measured {hint.label} on RTX 4060 Ti 8 GB
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
