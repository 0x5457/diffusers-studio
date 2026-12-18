import { useMemo, type ReactNode } from "react";
import { ArrowRight, CircleAlert, Download, HardDrive, Sparkles, Square } from "lucide-react";
import { findModel, getModel, resolveSizeGb, sessionKey, TASKS } from "../../../engine/catalog";
import { buildRequest, descriptorForTask, type BuiltRequest } from "../../../engine/forms";
import { computeDimensions, fitAspectArea, getAspect } from "../../../engine/dimensions";
import { cn } from "../../../lib/cn";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import type { TaskId } from "../../../engine/types";
import { Kbd, Spinner } from "../../ui/primitives";

function requestSummary(request: BuiltRequest): string {
  const p = request.params;
  const size = typeof p.width === "number" && typeof p.height === "number" ? `${p.width}×${p.height}` : null;
  if (request.task === "upscale") return `${size ?? "output"} · ${String(p.scale)}× · creativity ${String(p.creativity)}`;
  if (request.task === "video") return `${size} · ${String(p.frames)} frames · ${String(p.steps)} steps`;
  if (request.task === "music") return `${String(p.duration)} s · ${String(p.steps)} steps · ${p.bpm === "auto" ? "auto tempo" : `${String(p.bpm)} BPM`}`;
  const steps = `${String(p.steps)} ${Number(p.steps) === 1 ? "step" : "steps"}`;
  return `${size} · ${steps}`;
}

function dimensionsSummary(task: TaskId, forms: ReturnType<typeof useFormsState>): string {
  const model = getModel(forms.modelByTask[task]);
  if (task === "image") {
    const d = computeDimensions(getAspect(forms.image.aspect), { base: forms.image.base, ...model.dimensions });
    return `${d.width}×${d.height}`;
  }
  if (task === "edit") {
    const last = forms.editImages.at(-1);
    const d =
      forms.edit.aspect === "match" && last
        ? fitAspectArea(forms.edit.base * forms.edit.base, last.width / last.height, model.dimensions.multiple, model.dimensions.min, model.dimensions.max)
        : computeDimensions(getAspect(forms.edit.aspect === "match" ? "1:1" : forms.edit.aspect), { base: forms.edit.base, ...model.dimensions });
    return `${d.width}×${d.height}`;
  }
  if (task === "video") {
    const size = model.video?.sizes.find((s) => s.id === forms.video.sizeId) ?? model.video?.sizes[0];
    return size ? `${size.width}×${size.height}` : "";
  }
  if (task === "upscale") {
    const pic = forms.upscaleImage;
    return pic ? `${Math.round(pic.width * forms.upscale.scale)}×${Math.round(pic.height * forms.upscale.scale)}` : "1×–4×";
  }
  return `${forms.music.duration} s`;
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
  const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const dims = dimensionsSummary(activeTask, forms);

  const buttonBase = "relative flex h-13 w-full items-center justify-center gap-2.5 rounded-2xl px-4 text-[14.5px] font-semibold tracking-tight transition-all duration-200 active:scale-[0.985] disabled:pointer-events-none";

  let button: ReactNode;
  if (generating) {
    const pct = generating.percent !== null && generating.phase === "running" ? ` · ${Math.round(generating.percent * 100)}%` : "";
    const stepInfo = generating.phase === "running" && generating.step !== null && generating.totalSteps ? ` · ${generating.step}/${generating.totalSteps}` : "";
    if (generating.phase === "saving") {
      button = (
        <button type="button" disabled className={cn(buttonBase, "border border-white/10 bg-white/[0.05] text-mist-200")}>
          <Spinner /> Saving to gallery…
        </button>
      );
    } else {
      button = (
        <button
          type="button"
          onClick={cancel}
          className={cn(buttonBase, "border border-rose-400/30 bg-rose-500/[0.12] text-rose-100 hover:border-rose-400/50 hover:bg-rose-500/[0.2]")}
        >
          <Square className="size-3.5 fill-current" />
          {generating.phase === "loading" ? "Cancel loading" : `Stop generating${stepInfo}${pct}`}
          <span className="absolute right-3.5 top-1/2 hidden -translate-y-1/2 sm:block">
            <Kbd>Esc</Kbd>
          </span>
        </button>
      );
    }
  } else if (!gpuChecked) {
    button = (
      <button type="button" disabled className={cn(buttonBase, "border border-white/10 bg-white/[0.05] text-mist-300")}>
        <Spinner /> Checking your GPU…
      </button>
    );
  } else if (!gpuUsable) {
    button = (
      <button type="button" disabled className={cn(buttonBase, "border border-white/10 bg-white/[0.05] text-mist-300")}>
        <CircleAlert className="size-4.5 text-amber-300" /> WebGPU is required to generate
      </button>
    );
  } else {
    button = (
      <button
        type="button"
        onClick={generate}
        disabled={!built.ok}
        style={{ color: meta.theme.fg }}
        className={cn(buttonBase, "accent-bg shadow-[0_18px_44px_-16px_var(--accent-from)] hover:brightness-110 hover:shadow-[0_22px_50px_-14px_var(--accent-from)]", !built.ok && "opacity-45 saturate-50")}
      >
        <Sparkles className="size-4.5" strokeWidth={2.2} />
        <span>{loadedForCurrent ? meta.action : "Load & generate"}</span>
        <span className="absolute right-3.5 top-1/2 hidden -translate-y-1/2 items-center gap-0.5 sm:flex" style={{ color: meta.theme.fg }}>
          <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
          <Kbd>↵</Kbd>
        </span>
      </button>
    );
  }

  return (
    <div className="relative shrink-0 border-t border-white/[0.07] bg-ink-925/90 px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3.5 backdrop-blur-xl sm:px-5 lg:pb-4">
      <div className="pointer-events-none absolute inset-x-0 -top-16 h-16 bg-gradient-to-t from-ink-925/90 to-transparent" />
      <div className="relative space-y-2.5">
        {button}

        {generating ? (
          <p className="text-center text-[11.5px] leading-relaxed text-mist-400">
            {generating.phase === "loading"
              ? "Weights stream from huggingface.co and are cached for next time. Keep this tab open."
              : generating.phase === "saving"
                ? "Writing the result to your local gallery."
                : `${generating.notice ?? generating.stageLabel} · ${loadedModel?.name ?? model.name}`}
          </p>
        ) : !gpuChecked ? (
          <p className="text-center text-[11.5px] text-mist-500">Probing for a WebGPU adapter…</p>
        ) : !gpuUsable ? (
          <p className="text-[11.5px] leading-relaxed text-amber-200/85">{gpu?.reason ?? "Open this page in a WebGPU-capable browser (desktop Chrome or Edge)."}</p>
        ) : !built.ok ? (
          <p className="flex items-start justify-center gap-1.5 text-center text-[11.5px] leading-relaxed text-mist-400">
            <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-mist-500" />
            <span>{built.error}</span>
          </p>
        ) : (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[11.5px] text-mist-400">
              {loadedForCurrent ? (
                <>
                  <span className="inline-flex items-center gap-1.5 font-medium text-emerald-200">
                    <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" /> Model ready on GPU
                  </span>
                  <span className="text-mist-500">{dims}</span>
                  <span className="text-mist-600">·</span>
                  <span className="text-mist-500">Next run reuses loaded weights</span>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <HardDrive className="size-3.5 text-mist-500" />
                    {loadedModel ? (
                      <>
                        Replaces <span className="font-medium text-mist-200">{loadedModel.name}</span> with {model.name}
                      </>
                    ) : (
                      <>
                        First run downloads <span className="font-medium text-mist-200">≈ {sizeGb.toFixed(1)} GB</span>
                      </>
                    )}
                  </span>
                  <span className="text-mist-600">·</span>
                  <span className="font-mono text-[11px] text-mist-500">{dims}</span>
                </>
              )}
            </div>
            {!loadedForCurrent && (
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadOnly()}
                  disabled={status === "loading"}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium text-mist-300 underline decoration-white/20 underline-offset-4 transition hover:text-white hover:decoration-white/60 disabled:opacity-40"
                >
                  <Download className="size-3.5" /> Load weights only
                </button>
                <span className="text-[11.5px] text-mist-600">{built.ok ? requestSummary(built.request) : null}</span>
              </div>
            )}
            {loadedForCurrent && built.ok && (
              <div className="flex items-center justify-center gap-1.5 text-[11.5px] text-mist-500">
                <span className="font-mono text-[11px]">{requestSummary(built.request)}</span>
                <span className="text-mist-600">·</span>
                <span>Saved automatically to your gallery</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
