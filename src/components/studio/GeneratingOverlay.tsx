import { Check, CircleStop, Images, Sparkles } from "lucide-react";
import { getModel, TASKS } from "../../engine/catalog";
import type { TaskId } from "../../engine/types";
import { cn } from "../../lib/cn";
import { formatElapsed, formatEta } from "../../lib/format";
import { useTicker } from "../../lib/hooks";
import { useStudioStore } from "../../store/studio";
import { Kbd, ProgressBar, Spinner } from "../ui/primitives";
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

export function GeneratingOverlay() {
  const generating = useStudioStore((s) => s.generating);
  const load = useStudioStore((s) => s.pipeline.load);
  const cancel = useStudioStore((s) => s.cancel);
  const activeTask = useStudioStore((s) => s.activeTask);
  useTicker(250, Boolean(generating && generating.phase !== "loading"));
  if (!generating) return null;

  const model = getModel(generating.modelId);
  const meta = TASKS[generating.task];
  const theme = meta.theme;

  if (generating.phase === "loading") {
    return (
      <div className="relative flex min-h-[520px] flex-1 items-center justify-center overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-925/60 p-4 sm:p-8 animate-fade">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-30 [mask-image:radial-gradient(70%_70%_at_50%_40%,black,transparent)]" />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full opacity-25 blur-[110px]" style={{ background: `radial-gradient(circle, ${theme.from}, transparent 65%)` }} />
        <div className="relative z-10 flex w-full justify-center">
          <LoadProgressView snapshot={load} model={model} onCancel={activeTask === generating.task ? cancel : undefined} />
        </div>
      </div>
    );
  }

  if (generating.phase === "saving") {
    return (
      <div className="relative flex min-h-[520px] flex-1 items-center justify-center overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-925/60 p-8 animate-fade">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl accent-bg shadow-[0_20px_50px_-16px_var(--accent-from)]">
            <Spinner className="size-6 text-[var(--accent-fg)]" />
          </div>
          <div>
            <div className="font-display text-xl font-semibold text-white">Saving to your gallery</div>
            <div className="mt-1.5 text-sm text-mist-400">Writing the result to local IndexedDB — it will be here when you come back.</div>
          </div>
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
        ? `Tile ${generating.step} of ${generating.totalSteps}`
        : `Step ${generating.step} of ${generating.totalSteps}`
      : null;

  return (
    <div className="relative flex min-h-[540px] flex-1 flex-col overflow-hidden rounded-[28px] border border-white/[0.08] bg-ink-925/70 animate-fade">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-25 [mask-image:radial-gradient(75%_70%_at_50%_40%,black,transparent)]" />
      <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(60% 55% at 50% 40%, rgba(${theme.rgb}, 0.16), transparent 70%)` }} />

      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-5 sm:p-8">
        {generating.previewUrl ? (
          <div className="relative flex max-h-full flex-col items-center">
            <div className="checkerboard relative overflow-hidden rounded-2xl border border-white/10 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.9)]">
              <img key={generating.previewUrl} src={generating.previewUrl} alt="Live latent preview" className="max-h-[min(46dvh,460px)] w-auto max-w-full object-contain opacity-95 animate-fade" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
            </div>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-3 py-1 text-[11px] font-medium text-mist-200 backdrop-blur-md">
              <Sparkles className="size-3 text-[var(--accent-from)]" /> Live preview · decoded per step with TAEQI 2.1
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center text-center">
            <div className="relative flex size-44 items-center justify-center sm:size-52">
              <div className="absolute inset-0 rounded-full opacity-40 blur-3xl animate-pulse-soft accent-bg" />
              <div className="absolute inset-2 rounded-full border border-white/[0.08]" />
              <div className="absolute inset-6 rounded-full border border-dashed border-white/[0.1] animate-spin-slower" />
              <div className="absolute inset-0 rounded-full" style={{ background: `conic-gradient(from 0deg, transparent 0deg, ${theme.from} 90deg, ${theme.to} 180deg, transparent 280deg)`, maskImage: "radial-gradient(farthest-side, transparent calc(100% - 3px), black calc(100% - 2px))", WebkitMaskImage: "radial-gradient(farthest-side, transparent calc(100% - 3px), black calc(100% - 2px))", animation: "spin 3.2s linear infinite" }} />
              <div className="relative flex size-24 items-center justify-center rounded-[30px] accent-bg shadow-[0_24px_60px_-16px_var(--accent-from)] sm:size-28" style={{ animation: "float 5s ease-in-out infinite" }}>
                <Images className="size-10 sm:size-11" style={{ color: theme.fg }} strokeWidth={1.7} />
              </div>
              <span className="absolute left-5 top-7 size-2 rounded-full bg-white/80 animate-pulse-soft" />
              <span className="absolute bottom-8 right-6 size-2.5 rounded-full accent-bg animate-pulse-soft [animation-delay:-0.8s]" />
              <span className="absolute right-10 top-3 size-1.5 rounded-full bg-white/50 animate-float" />
            </div>
            <div className="mt-6 max-w-md">
              <div className="font-display text-2xl font-semibold tracking-tight text-white">{generating.stageLabel}</div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-mist-400">
                {generating.task === "image" && "Each step refines the noise into an image on your GPU."}
                {generating.task === "edit" && "Enable Live latent preview in Model options to watch each step decode."}
                {generating.task === "upscale" && "Kandinsky processes overlapping tiles one flow step at a time."}
                {generating.task === "video" && "Wan denoises all frames jointly — this is the slow part of video generation."}
                {generating.task === "music" && "ACE-Step is arranging your song at 25 latent frames per second."}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="relative m-3 mt-0 rounded-2xl border border-white/10 bg-ink-950/75 p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl sm:m-4 sm:mt-0 sm:p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {steps.map((label, index) => {
            const done = index < currentIndex;
            const active = index === currentIndex;
            return (
              <div key={label} className="flex items-center gap-2">
                {index > 0 && <span className={cn("hidden h-px w-5 sm:block", done || active ? "bg-white/25" : "bg-white/10")} />}
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                    done && "border-emerald-400/25 bg-emerald-400/10 text-emerald-200",
                    active && "border-[color-mix(in_srgb,var(--accent-from)_45%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_14%,transparent)] text-white",
                    !done && !active && "border-white/[0.07] bg-white/[0.02] text-mist-500",
                  )}
                >
                  {done ? <Check className="size-3" strokeWidth={3} /> : active ? <Spinner className="size-3" /> : <span className="size-1.5 rounded-full bg-mist-600" />}
                  {label}
                </span>
              </div>
            );
          })}
          <span className="ml-auto hidden font-mono text-[11px] tabular-nums text-mist-400 sm:block">
            {formatElapsed(elapsed)} elapsed{eta ? ` · ${eta}` : ""}
          </span>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-[17px] font-semibold tracking-tight text-white">{generating.stageLabel}</span>
              {stepText && <span className="font-mono text-[12px] tabular-nums text-[color-mix(in_srgb,var(--accent-from)_55%,white)]">{stepText}</span>}
              {pct !== null && <span className="font-mono text-[12px] tabular-nums text-mist-400">{Math.round(pct * 100)}%</span>}
            </div>
            <div className="mt-0.5 truncate text-[12px] text-mist-400">
              {generating.detail ?? (generating.notice ? generating.notice : `${model.name} · ${meta.title}`)}
            </div>
          </div>
          <button
            type="button"
            onClick={cancel}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-100 transition hover:border-rose-400/50 hover:bg-rose-500/20 active:scale-[0.98]"
          >
            <CircleStop className="size-4" /> Stop <Kbd>Esc</Kbd>
          </button>
        </div>

        <ProgressBar value={pct} className="mt-3.5" />

        <div className="mt-2.5 flex items-center justify-between text-[11.5px] text-mist-500">
          <span className="sm:hidden font-mono tabular-nums">
            {formatElapsed(elapsed)} elapsed{eta ? ` · ${eta}` : ""}
          </span>
          <span className="hidden sm:inline">{generating.notice ? generating.notice : inDenoise ? "Stopping is safe — partial results are discarded, the model stays loaded." : "Stages run in sequence on the GPU."}</span>
          <span className="hidden font-mono text-[11px] sm:inline">{model.name}</span>
        </div>
      </div>
    </div>
  );
}
