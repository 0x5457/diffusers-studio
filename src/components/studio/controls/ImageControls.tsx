import { useMemo } from "react";
import { defaultGguf, getModel, placementLabel, quantLabel } from "../../../engine/catalog";
import { computeDimensions, getAspect } from "../../../engine/dimensions";
import { IMAGE_PROMPTS, randomPrompt } from "../../../lib/prompts";
import { useStudioStore } from "../../../store/studio";
import { useFormsState } from "../../../store/selectors";
import { Badge } from "../../ui/primitives";
import {
  AdvancedSection,
  AspectPicker,
  Callout,
  ControlSection,
  GuidanceControl,
  ModelSwapHint,
  PlacementControl,
  PromptField,
  PromptIdeas,
  QuantControl,
  SeedControl,
  SizeControl,
  StepsControl,
  SwitchRow,
  TokenField,
} from "./shared";

export function ImageControls() {
  const forms = useFormsState();
  const form = forms.image;
  const model = getModel(forms.modelByTask.image);
  const patch = useStudioStore((s) => s.patchImage);
  const setToken = useStudioStore((s) => s.setToken);
  const dims = useMemo(() => computeDimensions(getAspect(form.aspect), { base: form.base, ...model.dimensions }), [form.aspect, form.base, model]);
  const useLora = model.lora?.mode === "toggle" ? form.useLora : false;
  const gguf = model.gguf ? (form.ggufFile ?? defaultGguf(model)) : undefined;
  const token = forms.tokens[model.id] ?? "";
  const advancedSummary = [gguf ? quantLabel(gguf) : null, model.lora?.mode === "toggle" ? (form.useLora ? "DMD2 on" : "DMD2 off") : null, placementLabel(form.placement).split(" · ")[0]]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <ControlSection title="Prompt">
        <PromptField
          value={form.prompt}
          onChange={(prompt) => patch({ prompt })}
          onDice={() => patch({ prompt: randomPrompt("image") })}
          placeholder="A weathered stone lighthouse on a cliff at dusk, oil painting, thick impasto brushstrokes…"
          hint={model.negativePrompt ? undefined : "This distilled model is guidance-free: describe what you want rather than what to avoid."}
        />
        <PromptIdeas items={IMAGE_PROMPTS.slice(0, 4).map((p) => ({ label: p.label, onClick: () => patch({ prompt: p.text }) }))} />
      </ControlSection>

      <ControlSection
        title="Frame"
        aside={
          <span className="font-mono text-[11px] tabular-nums text-fg-3">
            {dims.width} × {dims.height}
          </span>
        }
      >
        <AspectPicker value={form.aspect} onChange={(aspect) => patch({ aspect })} />
        <SizeControl
          options={model.dimensions.options}
          value={form.base}
          onChange={(base) => patch({ base })}
          hint={model.dimensions.multiple > 1 ? `Sides snap to multiples of ${model.dimensions.multiple} px.` : undefined}
        />
        {model.id.includes("ideogram") && form.base >= 2048 && (
          <Callout>Ideogram shines at 2048 px, especially with text. For a faster first run, try 1024 or enable the DMD2 2-step LoRA below.</Callout>
        )}
      </ControlSection>

      <ControlSection title="Sampling">
        <StepsControl model={model} useLora={useLora} value={form.steps} onChange={(steps) => patch({ steps })} />
        <GuidanceControl model={model} useLora={useLora} value={1} onChange={() => undefined} />
        <SeedControl task="image" />
      </ControlSection>

      <AdvancedSection description={advancedSummary}>
        {model.gguf && <QuantControl model={model} value={gguf} onChange={(file) => patch({ ggufFile: file })} />}

        {model.lora?.mode === "toggle" && (
          <div className="rounded-lg border border-line bg-surface p-3">
            <SwitchRow
              checked={form.useLora}
              onChange={(next) => patch({ useLora: next })}
              label={
                <span className="flex flex-wrap items-center gap-1.5">
                  {model.lora.name}
                  <Badge tone="bad">non-commercial</Badge>
                </span>
              }
              description={model.lora.note}
            />
          </div>
        )}

        {model.gated && <TokenField model={model} value={token} onChange={(value) => setToken(model.id, value)} />}

        <PlacementControl value={form.placement} onChange={(placement) => patch({ placement })} />
        <ModelSwapHint task="image" />
      </AdvancedSection>
    </>
  );
}
