import { useMemo } from "react";
import { ImagePlus, Plus, UploadCloud, X } from "lucide-react";
import { defaultGguf, effectiveGuidance, getModel, placementLabel, quantLabel } from "../../../engine/catalog";
import { computeDimensions, fitAspectArea, getAspect } from "../../../engine/dimensions";
import { cn } from "../../../lib/cn";
import { EDIT_PROMPTS, IMAGE_PROMPTS, randomPrompt } from "../../../lib/prompts";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Badge } from "../../ui/primitives";
import { Dropzone } from "../ImageDropzone";
import {
  AdvancedSection,
  AspectPicker,
  Callout,
  ControlSection,
  FieldRow,
  GuidanceControl,
  ModelSwapHint,
  PlacementControl,
  PromptField,
  PromptIdeas,
  QuantControl,
  SeedControl,
  SizeControl,
  SliderField,
  StepsControl,
  SwitchRow,
} from "./shared";

export function EditControls() {
  const forms = useFormsState();
  const form = forms.edit;
  const model = getModel(forms.modelByTask.edit);
  const images = forms.editImages;
  const patch = useStudioStore((s) => s.patchEdit);
  const addEditImages = useStudioStore((s) => s.addEditImages);
  const removeEditImage = useStudioStore((s) => s.removeEditImage);

  const useLora = model.lora?.mode === "always" ? true : model.lora?.mode === "toggle" ? form.useLora : false;
  const guidanceSpec = effectiveGuidance(model, useLora);
  const guidanceDisabled = Boolean(guidanceSpec?.disabled);
  const negativeThreshold = guidanceDisabled ? (guidanceSpec?.fixed ?? 1) : form.guidance;
  const canUseNegative = model.guidance ? negativeThreshold > 1 : false;
  const gguf = model.gguf ? (form.ggufFile ?? defaultGguf(model)) : undefined;
  const last = images.at(-1);

  const dims = useMemo(() => {
    if (form.aspect === "match" && last) {
      return fitAspectArea(form.base * form.base, last.width / last.height, model.dimensions.multiple, model.dimensions.min, model.dimensions.max);
    }
    return computeDimensions(getAspect(form.aspect === "match" ? "1:1" : form.aspect), { base: form.base, ...model.dimensions });
  }, [form.aspect, form.base, last, model]);

  const advancedSummary = [gguf ? quantLabel(gguf) : null, model.lora ? "DMD2 on" : null, model.livePreview && form.livePreview ? "Live preview" : null, placementLabel(form.placement).split(" · ")[0]]
    .filter(Boolean)
    .join(" · ");

  const insertMention = (index: number) => {
    const mention = `Picture ${index + 1}`;
    const separator = form.prompt.length === 0 || /\s$/.test(form.prompt) ? "" : " ";
    patch({ prompt: `${form.prompt}${separator}${mention} ` });
  };

  return (
    <>
      <ControlSection title="Reference pictures" aside={<span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-5">optional</span>}>
        {images.length === 0 ? (
          <Dropzone
            multiple
            onFiles={(files) => void addEditImages(files)}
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
                <div className="mt-0.5 text-[12.5px] font-medium text-fg-2">{dragging ? "Drop to attach pictures" : "Drop reference pictures"}</div>
                <div className="text-[11.5px] leading-relaxed text-fg-4">
                  or click to browse · PNG, JPEG, WebP · up to 4
                  <br />
                  Leave empty to generate from text alone.
                </div>
              </div>
            )}
          </Dropzone>
        ) : (
          <Dropzone
            multiple
            clickable={false}
            onFiles={(files) => void addEditImages(files)}
            className={({ dragging }) =>
              cn(
                "rounded-lg border bg-surface/50 p-2.5 transition-colors duration-150",
                dragging ? "border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]" : "border-line",
              )
            }
          >
            {({ openPicker, dragging }) => (
              <>
                <div className="grid grid-cols-4 gap-2">
                  {images.map((pic, index) => (
                    <div key={pic.id} className="group relative aspect-square overflow-hidden rounded-md border border-line bg-bg">
                      <img src={pic.previewUrl} alt={pic.name} className="h-full w-full object-cover" />
                      <span className="absolute left-1 top-1 rounded bg-black/70 px-1 py-0.5 font-mono text-[9px] leading-none text-white backdrop-blur-sm">Picture {index + 1}</span>
                      <button
                        type="button"
                        aria-label={`Remove Picture ${index + 1}`}
                        onClick={() => removeEditImage(pic.id)}
                        className="absolute right-1 top-1 flex size-5 items-center justify-center rounded bg-black/70 text-fg-2 opacity-0 transition hover:bg-red-500 hover:text-white focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X className="size-3" />
                      </button>
                    </div>
                  ))}
                  {images.length < 4 && (
                    <button
                      type="button"
                      onClick={openPicker}
                      className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed border-white/[0.14] bg-transparent text-fg-4 transition-colors hover:border-line-strong hover:bg-white/[0.03] hover:text-fg-2"
                    >
                      <Plus className="size-4" />
                      <span className="text-[10px] font-medium">Add</span>
                    </button>
                  )}
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2 px-0.5 text-[11px] text-fg-4">
                  <span className="truncate">{dragging ? "Drop to add…" : `${images.length} of 4 · ${images.map((p) => `${p.width}×${p.height}`).join(" · ")}`}</span>
                  <span className="inline-flex shrink-0 items-center gap-1">
                    <ImagePlus className="size-3" /> mention
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5 px-0.5">
                  {images.map((_, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => insertMention(index)}
                      className="inline-flex h-[26px] items-center rounded-md border border-line bg-surface px-2 font-mono text-[11px] text-fg-2 transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg"
                    >
                      + Picture {index + 1}
                    </button>
                  ))}
                </div>
              </>
            )}
          </Dropzone>
        )}
      </ControlSection>

      <ControlSection title={images.length ? "Edit instruction" : "Prompt"}>
        <PromptField
          value={form.prompt}
          onChange={(prompt) => patch({ prompt })}
          onDice={() => patch({ prompt: randomPrompt(images.length ? "edit" : "image") })}
          placeholder={
            images.length
              ? "Turn Picture 1 into a loose watercolor painting with soft blooms and paper grain…"
              : "A rain-soaked night market in Seoul, steam rising from food stalls, cinematic photo…"
          }
          hint={
            images.length
              ? "Refer to each picture by its label, e.g. “Combine Picture 1 and Picture 2…”. Keep what should stay unchanged explicit."
              : "No reference pictures attached — Qwen-Image generates from text. Add pictures above to edit instead."
          }
        />
        <PromptIdeas items={(images.length ? EDIT_PROMPTS : IMAGE_PROMPTS).slice(0, 4).map((p) => ({ label: p.label, onClick: () => patch({ prompt: p.text }) }))} />
      </ControlSection>

      <ControlSection
        title="Frame"
        aside={
          <span className="font-mono text-[11px] tabular-nums text-fg-3">
            {dims.width} × {dims.height}
          </span>
        }
      >
        <AspectPicker value={form.aspect} onChange={(aspect) => patch({ aspect })} allowMatch={images.length > 0} matchTitle="Match the last reference picture's aspect ratio" />
        <SizeControl
          label={images.length ? "Output area" : "Resolution"}
          options={model.dimensions.options}
          value={form.base}
          onChange={(base) => patch({ base })}
          hint={images.length && form.aspect === "match" ? "Same aspect as the last picture, fitted to this square-pixel area." : `Sides snap to multiples of ${model.dimensions.multiple} px to suit Qwen-Image's 2×2 patches.`}
        />
      </ControlSection>

      <ControlSection title="Sampling">
        <StepsControl model={model} useLora={useLora} value={form.steps} onChange={(steps) => patch({ steps })} />
        <GuidanceControl model={model} useLora={useLora} value={form.guidance} onChange={(guidance) => patch({ guidance })} />
        <FieldRow
          label="Negative prompt"
          aside={!canUseNegative ? <span className="font-mono text-[10.5px] text-fg-5">{guidanceDisabled ? "unused at 1" : "needs True CFG > 1"}</span> : undefined}
        >
          <textarea
            rows={2}
            value={form.negativePrompt}
            disabled={!canUseNegative}
            onChange={(event) => patch({ negativePrompt: event.target.value })}
            placeholder={canUseNegative ? "What to avoid: blurry, watermark, extra fingers, oversaturated…" : "Raise True CFG above 1 to steer away from things."}
            className="field min-h-[60px] resize-none leading-relaxed"
          />
        </FieldRow>
        <SeedControl task="edit" />
      </ControlSection>

      <AdvancedSection description={advancedSummary}>
        {model.gguf && <QuantControl model={model} value={gguf} onChange={(file) => patch({ ggufFile: file })} />}

        {model.lora && (
          <div className="space-y-3 rounded-lg border border-line bg-surface p-3">
            {model.lora.mode === "toggle" ? (
              <SwitchRow checked={form.useLora} onChange={(next) => patch({ useLora: next })} label={model.lora.name} description={model.lora.note} />
            ) : (
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-medium text-fg-2">
                  {model.lora.name}
                  <Badge tone="good">always on</Badge>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-fg-4">{model.lora.note}</p>
              </div>
            )}
            {model.lora.scaleSlider && useLora && (
              <SliderField
                label="LoRA strength"
                min={0}
                max={1.5}
                step={0.05}
                value={form.loraScale}
                onChange={(loraScale) => patch({ loraScale })}
                format={(v) => v.toFixed(2)}
                hint="Scales the adapter for this run (attention_kwargs.scale). 1.0 is the trained strength."
              />
            )}
          </div>
        )}

        {model.livePreview && (
          <SwitchRow
            checked={form.livePreview}
            onChange={(livePreview) => patch({ livePreview })}
            label="Live latent preview"
            description="Decode a rough preview after each step with the tiny TAEQI 2.1 decoder (~306 MB, downloaded once). Adds a little time per step."
          />
        )}

        <PlacementControl value={form.placement} onChange={(placement) => patch({ placement })} />
        {model.gated && <Callout tone="warn">Gated checkpoint — you will need a token in the vault before loading.</Callout>}
        <ModelSwapHint task="edit" />
      </AdvancedSection>
    </>
  );
}
