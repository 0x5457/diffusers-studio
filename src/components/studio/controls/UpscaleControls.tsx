import { ArrowRight, ImagePlus, RefreshCw, UploadCloud, X } from "lucide-react";
import { placementLabel } from "../../../engine/catalog";
import { cn } from "../../../lib/cn";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Dropzone } from "../ImageDropzone";
import { AdvancedSection, Callout, ControlSection, ModelSwapHint, PlacementControl, SliderField } from "./shared";

const FACTORS: { value: 1 | 2 | 4; label: string; name: string; desc: string }[] = [
  { value: 1, label: "1×", name: "Enhance", desc: "Same size. Cleans blur, noise and compression while keeping text legible." },
  { value: 2, label: "2×", name: "Double", desc: "Twice as wide and tall. A balanced boost for photos and art." },
  { value: 4, label: "4×", name: "Quadruple", desc: "Four times each side. Maximum new texture — best on clean inputs." },
];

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
      <ControlSection
        title="Source picture"
        aside={pic ? <span className="font-mono text-[11px] tabular-nums text-fg-3">{pic.width} × {pic.height}</span> : <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-5">required</span>}
      >
        {!pic ? (
          <Dropzone
            onFiles={(files) => files[0] && void setPicture(files[0])}
            className={({ dragging }) =>
              cn(
                "rounded-lg border border-dashed px-4 py-5 text-center transition-colors duration-150",
                dragging ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]" : "border-white/[0.12] bg-surface/40 hover:border-white/[0.24] hover:bg-surface-2/50",
              )
            }
          >
            {({ dragging }) => (
              <div className="flex flex-col items-center gap-1.5">
                <span className={cn("flex size-9 items-center justify-center rounded-lg border border-line bg-surface text-fg-3", dragging && "border-[var(--accent)] text-[var(--accent)]")}>
                  <UploadCloud className="size-4" />
                </span>
                <div className="mt-0.5 text-[12.5px] font-medium text-fg-2">{dragging ? "Drop the picture" : "Drop a picture or click to browse"}</div>
                <div className="text-[11.5px] leading-relaxed text-fg-4">PNG, JPEG or WebP · up to 40 MB · or paste with ⌘V</div>
              </div>
            )}
          </Dropzone>
        ) : (
          <Dropzone
            clickable={false}
            onFiles={(files) => files[0] && void setPicture(files[0])}
            className={({ dragging }) => cn("rounded-lg border bg-surface/50 p-2.5 transition-colors", dragging ? "border-[var(--accent)]" : "border-line")}
          >
            {({ openPicker, dragging }) => (
              <div className="flex items-center gap-3">
                <div className="checkerboard relative flex h-[74px] w-[98px] shrink-0 items-center justify-center overflow-hidden rounded-md border border-line">
                  <img src={pic.previewUrl} alt={pic.name} className="h-full w-full object-contain" />
                  {dragging && <div className="absolute inset-0 flex items-center justify-center bg-black/65 text-[10px] font-medium text-white">Drop to replace</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-medium text-fg">{pic.name}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-fg-4">
                    {pic.width} × {pic.height} px
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <button type="button" onClick={openPicker} className="inline-flex h-6 items-center gap-1 rounded-md border border-line bg-surface px-2 text-[11px] font-medium text-fg-2 transition-colors hover:border-line-strong hover:text-fg">
                      <RefreshCw className="size-2.5" /> Replace
                    </button>
                    <button type="button" onClick={clearPicture} className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] text-fg-4 transition-colors hover:bg-red-500/10 hover:text-red-300">
                      <X className="size-2.5" /> Remove
                    </button>
                  </div>
                </div>
              </div>
            )}
          </Dropzone>
        )}
        <Callout>No prompt needed — Kandinsky ImageSR is text-free and adds detail one flow step at a time, tile by tile.</Callout>
      </ControlSection>

      <ControlSection title="Upscale factor" aside={<span className="font-mono text-[10.5px] text-fg-5">1 step / tile</span>}>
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
                  "flex flex-col items-center justify-center gap-0.5 rounded-lg border py-2.5 transition-colors duration-150",
                  active
                    ? "border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]"
                    : "border-line bg-surface text-fg-2 hover:border-line-strong hover:bg-surface-2",
                )}
              >
                <span className={cn("font-mono text-[15px] font-semibold leading-tight", active ? "text-fg" : "text-fg-2")}>{factor.label}</span>
                <span className={cn("text-[11px] font-medium leading-tight", active ? "text-[color-mix(in_srgb,var(--accent)_65%,white)]" : "text-fg-4")}>{factor.name}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11.5px] leading-relaxed text-fg-4">{FACTORS.find((f) => f.value === form.scale)?.desc}</p>

        {pic && outW && outH ? (
          <div className="rounded-lg border border-line bg-surface px-3.5 py-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-5">Input</div>
                <div className="mt-1 font-mono text-[12.5px] tabular-nums text-fg-2">
                  {pic.width} × {pic.height}
                </div>
              </div>
              <ArrowRight className="size-3.5 shrink-0 text-fg-5" />
              <div className="text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-5">Output</div>
                <div className="mt-1 font-mono text-[12.5px] font-semibold tabular-nums text-fg">
                  {outW} × {outH}
                </div>
              </div>
            </div>
            <div className="mt-2.5 border-t border-line pt-2 text-right font-mono text-[10.5px] text-fg-4">
              {megapixels !== null ? `${megapixels >= 10 ? megapixels.toFixed(0) : megapixels.toFixed(1)} MP` : "tiny"} · {form.scale}×
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-white/[0.1] px-3.5 py-3 text-[11.5px] text-fg-4">
            <ImagePlus className="size-3.5 shrink-0" /> Add a picture above to preview the output size.
          </div>
        )}
        {large && (
          <Callout tone="warn">
            Output is {outW} × {outH} px. Tiled decoding works, but expect a long run and high GPU memory use. For a first pass, try 2× on a picture up to ~2048 px.
          </Callout>
        )}
      </ControlSection>

      <ControlSection title="Creativity">
        <SliderField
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

      <AdvancedSection description={`Overlap ${Math.round(form.overlap * 100)}% · ${placementLabel(form.placement).split(" · ")[0]}`}>
        <SliderField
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
