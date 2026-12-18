import { Check, Square } from "lucide-react";
import { getModel, TASKS } from "../../engine/catalog";
import type { TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { formatElapsed, formatEta } from "../../lib/format";
import { useTicker } from "../../lib/hooks";
import { useStudioStore } from "../../store/studio";
import { Button, Spinner } from "../ui/button";
import { TASK_ICONS } from "../ui/icons";
import { Kbd, ProgressBar } from "../ui/primitives";
import { LoadProgressView } from "./LoadProgressView";

function stagesFor(task: TaskId): [string, string, string] {
  switch (task) {
    case "music":
      return ["Read prompt & lyrics", "Sample the song", "Decode 48 kHz audio"];
    case "video":
      return ["Read the prompt", "Diffuse frames", "Decode video"];
    case "upscale":
      return ["Encode the picture", "Enhance tiles", "Decode the result"];
    default:
      return ["Read the prompt", "Denoise latents", "Decode pixels"];
  }
}

function stageIndex(stage: string): number {
  if (stage === "vae") return 2;
  if (stage === "denoise") return 1;
  return 0;
}

const BAR_HEIGHTS = Array.from({ length: 30 }, (_, i) => 26 + Math.round(Math.abs(Math.sin((i + 1) * 0.82) * Math.cos(i * 0.37)) * 74));

export function GeneratingOverlay() {
  const generating = useStudioStore((s) => s.generating);
  const load = useStudioStore((s) => s.pipeline.load);
  const cancel = useStudioStore((s) => s.cancel);
  useTicker(250, Boolean(generating && generating.phase !== "loading"));
  if (!generating) return null;

  const model = getModel(generating.modelId);
  const meta = TASKS[generating.task];
  const theme = meta.theme;
  const TaskIcon = TASK_ICONS[generating.task];

  if (generating.phase === "loading") {
    return (
      <div className="relative flex min-h-[540px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface/30 p-4 animate-fade-in sm:p-8">
        <div className="dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(70%_65%_at_50%_40%,black,transparent)]" />
        <div className="relative z-10 flex w-full justify-center">
          <LoadProgressView snapshot={load} model={model} onCancel={cancel} />
        </div>
      </div>
    );
  }

  if (generating.phase === "saving") {
    return (
      <div className="flex min-h-[540px] flex-1 flex-col items-center justify-center gap-3.5 rounded-xl border border-line bg-surface/30 animate-fade-in">
        <Spinner className="size-5 text-fg-3" />
        <div className="text-center">
          <div className="text-[14px] font-medium text-fg">Saving to library</div>
          <div className="mt-1 text-[12.5px] text-fg-4">Writing the result to local IndexedDB.</div>
        </div>
      </div>
    );
  }

  const elapsed = Math.max(0, (performance.now() - generating.startedAt) / 1000);
  const steps = stagesFor(generating.task);
  const currentIndex = stageIndex(generating.stage);
  const pct = generating.percent;
  const inDenoise = generating.stage === "denoise";
  const etaSeconds = inDenoise && generating.step && generating.totalSteps && generating.step > 0 ? (elapsed / generating.step) * (generating.totalSteps - generating.step) : null;
  const eta = formatEta(etaSeconds);
  const stepText =
    inDenoise && generating.step !== null && generating.totalSteps
      ? generating.task === "upscale"
        ? `tile ${generating.step}/${generating.totalSteps}`
        : `step ${generating.step}/${generating.totalSteps}`
      : null;
  const barCount = BAR_HEIGHTS.length;
  const filled = pct !== null ? Math.round(pct * barCount) : Math.round(((elapsed % 6) / 6) * barCount);

  return (
    <div className="relative flex min-h-[560px] flex-1 flex-col overflow-hidden rounded-xl border border-line bg-surface/30 animate-fade-in">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(70%_60%_at_50%_35%,black,transparent)]" />

      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden p-6">
        {generating.previewUrl ? (
          <div className="flex flex-col items-center">
            <div className="checkerboard overflow-hidden rounded-lg border border-line p-1.5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)]">
              <img key={generating.previewUrl} src={generating.previewUrl} alt="Live latent preview" className="max-h-[min(44dvh,420px)] w-auto max-w-full rounded-md object-contain animate-fade-in" />
            </div>
            <div className="mt-3.5 inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-fg-4">
              <span className="size-1.5 animate-pulse rounded-full bg-[var(--accent)]" /> Live preview · TAEQI 2.1
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className="flex size-12 items-center justify-center rounded-xl border border-line bg-panel">
              <TaskIcon className="size-5" style={{ color: `rgb(${theme.rgb})` }} strokeWidth={1.9} />
            </div>
            <div className="mt-6 flex h-14 items-end gap-[3px]" aria-hidden="true">
              {BAR_HEIGHTS.map((height, index) => {
                const done = index < filled;
                const frontier = index === Math.min(barCount - 1, filled);
                return (
                  <span
                    key={index}
                    className={cn("w-[3px] rounded-full transition-colors duration-500", done ? "bg-[var(--accent)]" : "bg-white/[0.11]")}
                    style={{ height: `${height}%`, opacity: frontier ? 1 : undefined, animation: frontier ? "pulse-soft 1.1s ease-in-out infinite" : undefined }}
                  />
                );
              })}
            </div>
            <div className="mt-5 text-[13px] font-medium text-fg">{generating.stageLabel}</div>
            <div className="mt-1 max-w-xs text-[12px] leading-relaxed text-fg-4">
              {generating.task === "image" && "Each step refines the noise into an image on your GPU."}
              {generating.task === "edit" && "Enable Live latent preview in Model options to watch each step decode."}
              {generating.task === "upscale" && "Kandinsky processes overlapping tiles one flow step at a time."}
              {generating.task === "video" && "Wan denoises all frames jointly — this is the slow part of video."}
              {generating.task === "music" && "ACE-Step arranges the song at 25 latent frames per second."}
            </div>
          </div>
        )}
      </div>

      <div className="relative border-t border-line bg-panel/80 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {steps.map((label, index) => {
            const done = index < currentIndex;
            const active = index === currentIndex;
            return (
              <div key={label} className="flex items-center gap-3">
                {index > 0 && <span className="h-px w-4 bg-line" aria-hidden="true" />}
                <span className={cn("inline-flex items-center gap-1.5 text-[11.5px] font-medium", done ? "text-fg-3" : active ? "text-fg" : "text-fg-5")}>
                  {done ? <Check className="size-3 text-emerald-400" strokeWidth={2.5} /> : active ? <Spinner className="size-3 text-[var(--accent)]" /> : <span className="font-mono text-[10px]">0{index + 1}</span>}
                  {label}
                </span>
              </div>
            );
          })}
          <span className="ml-auto hidden font-mono text-[10.5px] tabular-nums text-fg-4 sm:inline">
            {formatElapsed(elapsed)} elapsed{eta ? ` · ${eta}` : ""}
          </span>
        </div>

        <div className="mt-3.5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[14px] font-medium tracking-[-0.01em] text-fg">{generating.stageLabel}</span>
              {stepText && <span className="font-mono text-[11.5px] tabular-nums text-[color-mix(in_srgb,var(--accent)_70%,white)]">{stepText}</span>}
              {pct !== null && <span className="ml-auto font-mono text-[12px] tabular-nums text-fg-2 sm:ml-0">{Math.round(pct * 100)}%</span>}
            </div>
            <div className="mt-0.5 truncate text-[11.5px] text-fg-4">{generating.detail ?? generating.notice ?? `${model.name} · ${meta.title}`}</div>
          </div>
          <Button variant="secondary" size="sm" icon={<Square className="size-3 fill-current" />} onClick={cancel} className="shrink-0">
            Stop <Kbd>Esc</Kbd>
          </Button>
        </div>

        <ProgressBar value={pct} className="mt-3.5" />

        <div className="mt-2.5 flex items-center justify-between gap-3 font-mono text-[10.5px] text-fg-4">
          <span className="inline-flex items-center gap-x-2 truncate">
            <span className="text-fg-3 sm:hidden">{formatElapsed(elapsed)} elapsed</span>
            <span className="hidden sm:inline">{model.name}</span>
            <span className="hidden text-fg-5 sm:inline">·</span>
            <span className="hidden truncate sm:inline">{generating.notice ?? (inDenoise ? "stopping keeps the model loaded" : "runs locally on WebGPU")}</span>
          </span>
          <span className="hidden shrink-0 sm:inline">{eta ?? "local"}</span>
        </div>
      </div>
    </div>
  );
}
