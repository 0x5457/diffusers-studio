import { Clapperboard, Film, Gauge, Sparkles } from "lucide-react";
import { effectiveGuidance, getModel, placementLabel } from "../../../engine/catalog";
import { cn } from "../../../lib/cn";
import { randomPrompt, VIDEO_PROMPTS } from "../../../lib/prompts";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Badge, Switch, inputClass } from "../../ui/primitives";
import {
  AdvancedSection,
  Callout,
  ControlSection,
  GuidanceControl,
  ModelSwapHint,
  PlacementControl,
  PromptField,
  PromptIdeas,
  SeedControl,
  StepsControl,
} from "./shared";

export function VideoControls() {
  const forms = useFormsState();
  const form = forms.video;
  const model = getModel(forms.modelByTask.video);
  const video = model.video!;
  const patch = useStudioStore((s) => s.patchVideo);
  const gpu = useStudioStore((s) => s.gpu);

  const useLora = model.lora?.mode === "toggle" ? form.useLora : false;
  const size = video.sizes.find((s) => s.id === form.sizeId) ?? video.sizes[0]!;
  const frameOption = video.frames.find((f) => f.frames === form.frames) ?? video.frames[0]!;
  const guidanceSpec = effectiveGuidance(model, useLora);
  const guidanceLocked = Boolean(guidanceSpec?.disabled);
  const guidanceValue = guidanceLocked ? (guidanceSpec?.fixed ?? 1) : form.guidance;
  const canUseNegative = guidanceValue > 1;
  const seconds = frameOption.frames / video.fps;
  const showDraftTip = frameOption.frames >= 49 || size.width * size.height > 300_000;
  const f16 = Boolean(gpu?.shaderF16);

  const advancedSummary = [useLora ? "CausVid LoRA · 4 steps" : "Full sampling", form.cache ? "Block cache on" : null, form.halfPrecision ? "FP16 denoiser" : "FP32 denoiser", `Memory: ${placementLabel(form.placement).split(" · ")[0]}`]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <ControlSection title="Shot description">
        <PromptField
          value={form.prompt}
          onChange={(prompt) => patch({ prompt })}
          onDice={() => patch({ prompt: randomPrompt("video") })}
          placeholder="A red fox trots across fresh snow in a birch forest, camera tracking beside it at eye level, one continuous shot…"
          hint="Wan responds well to one clear subject, concrete motion and an explicit camera move. Keep it to a single continuous shot."
        />
        <PromptIdeas items={VIDEO_PROMPTS.slice(0, 4).map((p) => ({ label: p.label, onClick: () => patch({ prompt: p.text }) }))} />
      </ControlSection>

      <ControlSection title="Frame &amp; length" aside={<span className="font-mono text-[11px] tabular-nums text-mist-400">{size.width} × {size.height} · {seconds.toFixed(1)} s</span>}>
        <div className="space-y-2">
          <div className="text-[13px] font-medium text-mist-200">Resolution</div>
          <div className="grid grid-cols-2 gap-1.5">
            {video.sizes.map((option) => {
              const active = option.id === size.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => patch({ sizeId: option.id })}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all duration-200",
                    active
                      ? "border-[color-mix(in_srgb,var(--accent-from)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_12%,transparent)]"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16] hover:bg-white/[0.04]",
                  )}
                >
                  <span className={cn("font-mono text-[12.5px] tabular-nums", active ? "font-semibold text-white" : "text-mist-200")}>{option.label}</span>
                  {option.tag && <span className={cn("shrink-0 text-[10px] font-medium", active ? "text-[color-mix(in_srgb,var(--accent-from)_55%,white)]" : "text-mist-500")}>{option.tag}</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-medium text-mist-200">Clip length</span>
            <span className="font-mono text-[11px] text-mist-500">{frameOption.frames} frames</span>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {video.frames.map((option) => {
              const active = option.frames === frameOption.frames;
              return (
                <button
                  key={option.frames}
                  type="button"
                  aria-pressed={active}
                  title={`${option.seconds} at ${video.fps} fps`}
                  onClick={() => patch({ frames: option.frames })}
                  className={cn(
                    "flex flex-col items-center gap-0.5 rounded-xl border px-1 py-2 transition-all duration-200",
                    active
                      ? "border-transparent accent-bg shadow-[0_10px_24px_-14px_var(--accent-from)]"
                      : "border-white/[0.07] bg-white/[0.02] text-mist-300 hover:border-white/[0.16] hover:bg-white/[0.04]",
                  )}
                  style={active ? { color: "var(--accent-fg, #fff)" } : undefined}
                >
                  <span className={cn("font-mono text-[13px] font-semibold tabular-nums", active ? "" : "text-mist-100")}>{option.label}</span>
                  <span className={cn("text-[10px] tabular-nums", active ? "opacity-70" : "text-mist-500")}>{option.frames} f</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11.5px] text-mist-500">16 fps · {frameOption.frames} frames = {seconds.toFixed(1)} seconds. Non 4k+1 counts are rounded down by Wan.</p>
        </div>

        {showDraftTip && (
          <Callout tone="info" icon={<Gauge className="size-3.5" />}>
            Video diffusion is slow. For a quick first test pick <strong className="font-semibold text-mist-100">416 × 256</strong> and <strong className="font-semibold text-mist-100">1 s</strong> — then scale up once you know your speed.
          </Callout>
        )}
      </ControlSection>

      <ControlSection title="Sampling">
        <StepsControl model={model} useLora={useLora} value={form.steps} onChange={(steps) => patch({ steps })} />
        <GuidanceControl model={model} useLora={useLora} value={form.guidance} onChange={(guidance) => patch({ guidance })} />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="video-negative" className="text-[13px] font-medium text-mist-200">
              Negative prompt
            </label>
            {!canUseNegative && <span className="text-[11px] text-mist-500">{guidanceLocked ? "CausVid runs guidance-free" : "enabled above guidance 1"}</span>}
          </div>
          <textarea
            id="video-negative"
            rows={2}
            value={form.negativePrompt}
            disabled={!canUseNegative}
            onChange={(event) => patch({ negativePrompt: event.target.value })}
            placeholder={canUseNegative ? "What to avoid: blurry, distorted faces, flicker, text overlays, jitter…" : "Turn off the CausVid LoRA and raise guidance to use a negative prompt."}
            className={cn(inputClass, "min-h-[62px] resize-none leading-relaxed", !canUseNegative && "cursor-not-allowed opacity-50")}
          />
        </div>
        <SeedControl task="video" />
      </ControlSection>

      <AdvancedSection description={advancedSummary}>
        {model.lora?.mode === "toggle" && (
          <div className="rounded-xl border border-white/[0.07] bg-black/20 p-3">
            <Switch
              checked={form.useLora}
              onChange={(useLora) => patch({ useLora })}
              label={
                <span className="flex flex-wrap items-center gap-1.5">
                  {model.lora.name}
                  <Badge tone="bad">non-commercial</Badge>
                </span>
              }
              description={model.lora.note}
            />
            {useLora && <p className="mt-2 text-[11.5px] leading-relaxed text-mist-500">With CausVid on: {model.lora.steps} steps, guidance 1. Turning it off switches to {model.steps.default} steps, guidance {model.guidance?.default ?? 5} and unlocks the negative prompt.</p>}
          </div>
        )}

        <Switch
          checked={form.cache}
          onChange={(cache) => patch({ cache })}
          label={
            <span className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-amber-300" /> First-block cache
            </span>
          }
          description="Skip the remaining transformer blocks on steps that barely change (threshold 0.05). Speeds up denoising and visibly changes the output slightly."
        />

        <div className="space-y-1.5">
          <Switch
            checked={form.halfPrecision && f16}
            onChange={(halfPrecision) => patch({ halfPrecision })}
            disabled={!f16}
            label={
              <span className="flex items-center gap-1.5">
                <Film className="size-3.5 text-mist-400" /> FP16 denoiser
              </span>
            }
            description={
              f16
                ? "Compute the transformer in float16 instead of float32: roughly half the memory and faster steps. Text encoder and VAE stay float32."
                : "This adapter does not expose the shader-f16 feature, so the denoiser stays in float32. Try Chrome or Edge on a desktop GPU."
            }
          />
        </div>

        <div className="space-y-2">
          <PlacementControl value={form.placement} onChange={(placement) => patch({ placement })} />
        </div>
        <Callout icon={<Clapperboard className="size-3.5" />}>Text encoder: UMT5-XXL in Q5_K_M GGUF (4.2 GB) · denoiser: FP16 (2.8 GB) · VAE (0.5 GB) · encoded to H.264 MP4 at 16 fps via WebCodecs.</Callout>
        <ModelSwapHint task="video" />
      </AdvancedSection>
    </>
  );
}
