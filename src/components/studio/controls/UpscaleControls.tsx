import { ArrowRight, ImagePlus, RefreshCw, Sparkles, UploadCloud, X } from "lucide-react";
import { placementLabel } from "../../../engine/catalog";
import { cn } from "../../../lib/cn";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Slider } from "../../ui/primitives";
import { Dropzone } from "../ImageDropzone";
import { AdvancedSection, Callout, ControlSection, ModelSwapHint, PlacementControl } from "./shared";

const FACTORS: { value: 1 | 2 | 4; label: string; name: string; desc: string }[] = [
  { value: 1, label: "1×", name: "Enhance", desc: "Same size. Cleans blur, noise and compression while keeping text legible." },
  { value: 2, label: "2×", name: "Double", desc: "Twice as wide and tall. A balanced boost for photos and art." },
  { value: 4, label: "4×", name: "Quadruple", desc: "Four times each side. Maximum new texture — best on clean inputs." },
];

const DROPZONE_ACTIVE = "border-[color-mix(in_srgb,var(--accent-from)_65%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_10%,transparent)]";

export function UpscaleControls() {
  const forms = useFormsState();
  const form = forms.upscale;
  const pic = forms.upscaleImage;
  const patch = useStudioStore((s) => s.patchUpscale);
  const setPicture = useStudioStore((s) => s.setUpscalePicture);
  const clearPicture = useStudioStore((s) => s.clearUpscalePicture);

  const outW = pic ? Math.round(pic.width * form.scale) : null;
  const outH = pic ? Math.round(pic.height * form.scale) : null;
  const megapixels = outW && outH ? (outW * outH) / 1_000_000 : null;
  const large = outW !== null && outH !== null && Math.max(outW, outH) > 4096;

  return (
    <>
      <ControlSection title="Source picture" aside={pic ? <span className="font-mono text-[11px] text-mist-400">{pic.width} × {pic.height}</span> : <span className="text-[11px] text-mist-500">required</span>}>
        {!pic ? (
          <Dropzone
            onFiles={(files) => files[0] && void setPicture(files[0])}
            className={({ dragging }) =>
              cn(
                "rounded-2xl border border-dashed px-4 py-5 text-center transition-all duration-200",
                dragging ? DROPZONE_ACTIVE : "border-white/[0.14] bg-white/[0.02] hover:border-white/[0.28] hover:bg-white/[0.035]",
              )
            }
          >
            {({ dragging }) => (
              <div className="flex flex-col items-center gap-1.5">
                <span className={cn("flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-mist-300", dragging && "accent-bg border-transparent")}>
                  <UploadCloud className="size-4.5" />
                </span>
                <div className="text-[13px] font-medium text-mist-100">{dragging ? "Drop the picture" : "Drop a picture or click to browse"}</div>
                <div className="text-[11.5px] leading-relaxed text-mist-500">PNG, JPEG or WebP · up to 40 MB · or paste with ⌘V</div>
              </div>
            )}
          </Dropzone>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
            <Dropzone
              clickable={false}
              onFiles={(files) => files[0] && void setPicture(files[0])}
              className={({ dragging }) => cn("relative p-2.5 transition-all duration-200", dragging && "bg-[color-mix(in_srgb,var(--accent-from)_10%,transparent)]")}
            >
              {({ openPicker, dragging }) => (
                <div className="flex items-center gap-3">
                  <div className="checkerboard relative flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10">
                    <img src={pic.previewUrl} alt={pic.name} className="h-full w-full object-contain" />
                    {dragging && <div className="absolute inset-0 flex items-center justify-center bg-black/60 text-[10px] font-medium text-white">Drop to replace</div>}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-mist-100">{pic.name}</div>
                    <div className="mt-0.5 font-mono text-[11.5px] text-mist-400">
                      {pic.width} × {pic.height} px
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button type="button" onClick={openPicker} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 text-[11.5px] font-medium text-mist-200 transition hover:bg-white/[0.08] hover:text-white">
                        <RefreshCw className="size-3" /> Replace
                      </button>
                      <button type="button" onClick={clearPicture} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11.5px] text-mist-400 transition hover:bg-rose-500/10 hover:text-rose-200">
                        <X className="size-3" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </Dropzone>
          </div>
        )}
        <Callout icon={<Sparkles className="size-3.5" />}>No prompt needed — Kandinsky ImageSR is text-free and adds detail one flow step at a time, tile by tile.</Callout>
      </ControlSection>

      <ControlSection title="Upscale factor" aside={<span className="text-[11px] text-mist-500">one step per tile</span>}>
        <div className="grid grid-cols-3 gap-2">
          {FACTORS.map((factor) => {
            const active = form.scale === factor.value;
            return (
              <button
                key={factor.value}
                type="button"
                aria-pressed={active}
                onClick={() => patch({ scale: factor.value })}
                className={cn(
                  "rounded-2xl border p-3 text-center transition-all duration-200",
                  active
                    ? "border-[color-mix(in_srgb,var(--accent-from)_55%,transparent)] bg-[color-mix(in_srgb,var(--accent-from)_12%,transparent)] shadow-[0_12px_30px_-18px_var(--accent-from)]"
                    : "border-white/[0.07] bg-white/[0.02] hover:border-white/[0.16] hover:bg-white/[0.04]",
                )}
              >
                <div className={cn("font-display text-2xl font-semibold tracking-tight", active ? "text-white" : "text-mist-200")}>{factor.label}</div>
                <div className={cn("mt-0.5 text-[12px] font-medium", active ? "text-[color-mix(in_srgb,var(--accent-from)_55%,white)]" : "text-mist-400")}>{factor.name}</div>
              </button>
            );
          })}
        </div>
        <p className="text-xs leading-relaxed text-mist-400">{FACTORS.find((f) => f.value === form.scale)?.desc}</p>

        {pic && outW && outH ? (
          <div className="rounded-2xl border border-white/[0.07] bg-black/25 px-3.5 py-3">
            <div className="flex items-center justify-between gap-2 text-[12.5px]">
              <div>
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.15em] text-mist-500">Input</div>
                <div className="mt-0.5 font-mono tabular-nums text-mist-300">{pic.width} × {pic.height}</div>
              </div>
              <ArrowRight className="size-4 shrink-0 text-mist-600" />
              <div className="text-right">
                <div className="text-[10.5px] font-semibold uppercase tracking-[0.15em] text-mist-500">Output</div>
                <div className="mt-0.5 font-mono font-semibold tabular-nums text-white accent-text">{outW} × {outH}</div>
              </div>
            </div>
            <div className="mt-2 border-t border-white/[0.06] pt-2 text-right text-[11px] text-mist-500">
              {megapixels !== null && megapixels >= 0.01 ? `${megapixels >= 10 ? megapixels.toFixed(0) : megapixels.toFixed(1)} megapixels` : "tiny output"} · {form.scale}× upscale
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-2xl border border-dashed border-white/[0.1] px-3.5 py-3 text-[12px] text-mist-500">
            <ImagePlus className="size-4 shrink-0" /> Add a picture above to preview the output size.
          </div>
        )}
        {large && (
          <Callout tone="warn">
            Output is {outW} × {outH} px. Tiled decoding works, but expect a long run and high GPU memory use. For a first pass, try 2× on a picture up to ~2048 px.
          </Callout>
        )}
      </ControlSection>

      <ControlSection title="Creativity">
        <Slider
          label="Detail synthesis"
          min={0}
          max={8}
          step={1}
          value={form.creativity}
          onChange={(creativity) => patch({ creativity })}
          format={(v) => `${v} / 8`}
          ticks={[
            { value: 0, label: "Faithful" },
            { value: 4, label: "Balanced · default" },
            { value: 8, label: "Creative" },
          ]}
          hint="Lower levels preserve fine text and true detail; higher levels invent more texture. 4 is the calibrated default."
        />
      </ControlSection>

      <AdvancedSection description={`Overlap ${Math.round(form.overlap * 100)}% · Memory: ${placementLabel(form.placement).split(" · ")[0]}`}>
        <Slider
          label="Tile overlap"
          min={0.1}
          max={0.5}
          step={0.05}
          value={form.overlap}
          onChange={(overlap) => patch({ overlap })}
          format={(v) => `${Math.round(v * 100)} %`}
          hint="How much neighbouring tiles share. More overlap smooths seams at the cost of extra tile passes."
        />
        <PlacementControl value={form.placement} onChange={(placement) => patch({ placement })} />
        <Callout>The denoiser runs in bfloat16; the VAE (0.17 GB) and GGUF transformer (4.2 GB) are prepared locally and uploaded per stage by default.</Callout>
        <ModelSwapHint task="upscale" />
      </AdvancedSection>
    </>
  );
}
