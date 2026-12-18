import { describe, expect, it } from "vitest";
import {
  commercialLabel,
  defaultGguf,
  defaultModelForTask,
  effectiveGuidance,
  effectiveSteps,
  getModel,
  MODELS,
  modelsForTask,
  quantLabel,
  resolveSizeGb,
  sessionKey,
  TASKS,
  TASK_ORDER,
} from "./catalog";
import { SUPPORTED_MODELS } from "@huggingface/diffusers";

describe("model catalogue", () => {
  it("has unique ids and at least one model per task", () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const task of TASK_ORDER) {
      expect(modelsForTask(task).length).toBeGreaterThanOrEqual(1);
      expect(defaultModelForTask(task).task).toBe(task);
      expect(TASKS[task].action.length).toBeGreaterThan(5);
    }
  });

  it("only references checkpoints the library actually supports", () => {
    for (const model of MODELS) {
      const entry = SUPPORTED_MODELS[model.id];
      expect(entry, `${model.id} should be in SUPPORTED_MODELS`).toBeDefined();
      expect(entry?.kind).toBe("pipeline");
      if (entry?.kind === "pipeline") {
        expect(entry.pipeline).toBe(model.pipeline);
        if (model.gguf) {
          const allowed = entry.gguf ?? [];
          for (const q of model.gguf) expect(allowed).toContain(q.file);
          expect(defaultGguf(model)).toBe(model.gguf[0]!.file);
        }
      }
    }
  });

  it("references supported LoRA repositories and weights", () => {
    for (const model of MODELS) {
      if (!model.lora) continue;
      const entry = SUPPORTED_MODELS[model.lora.repo];
      expect(entry?.kind, `${model.lora.repo}`).toBe("lora");
      if (entry?.kind === "lora") {
        if (model.lora.weightName) expect(entry.weight_names).toContain(model.lora.weightName);
        expect(entry.pipeline).toBe(model.pipeline);
      }
    }
  });

  it("has sane numeric metadata", () => {
    for (const model of MODELS) {
      expect(model.sizeGb).toBeGreaterThan(0.1);
      expect(model.dimensions.default).toBeGreaterThanOrEqual(model.dimensions.min);
      if (model.dimensions.multiple > 1) {
        expect(model.dimensions.default % model.dimensions.multiple).toBe(0);
        for (const option of model.dimensions.options) expect(option % model.dimensions.multiple).toBe(0);
      }
      expect(model.steps.default).toBeGreaterThanOrEqual(model.steps.min);
      expect(model.steps.default).toBeLessThanOrEqual(model.steps.max);
      if (model.gguf) {
        for (const q of model.gguf) expect(q.sizeGb).toBeGreaterThan(1);
        expect(model.sizeGb).toBeCloseTo(model.gguf[0]!.sizeGb, 5);
      }
      if (model.task === "video") {
        expect(model.video?.fps).toBe(16);
        for (const size of model.video?.sizes ?? []) {
          expect(size.width % 16).toBe(0);
          expect(size.height % 16).toBe(0);
          expect(size.width % 2).toBe(0);
          expect(size.height % 2).toBe(0);
        }
        for (const frame of model.video?.frames ?? []) expect((frame.frames - 1) % 4).toBe(0);
      }
      if (model.licenseNote || model.commercial !== "yes") {
        expect(["check", "no"]).toContain(model.commercial);
      }
    }
  });
});

describe("catalog helpers", () => {
  it("resolves sizes and quant labels", () => {
    const qwen = getModel("unsloth/Qwen-Image-2.1-Turbo-GGUF");
    expect(resolveSizeGb(qwen)).toBeCloseTo(9.3, 5);
    expect(resolveSizeGb(qwen, "qwen-image-2.1-turbo-Q2_K.gguf")).toBeCloseTo(7.6, 5);
    expect(quantLabel("qwen-image-2.1-turbo-Q4_K_M.gguf")).toBe("Q4_K_M");
    expect(quantLabel("flux-3-image-klein-UD-Q4_K_XL.gguf")).toBe("UD-Q4_K_XL");
    expect(quantLabel("Kandinsky-ImageSR-2.0-x1-Q8_0.gguf")).toBe("Q8_0");
  });

  it("switches step and guidance recipes with the LoRA toggle", () => {
    const ideogram = getModel("ideogram-ai/Ideogram-4.6-dev-nf4");
    expect(effectiveSteps(ideogram, true).value.default).toBe(2);
    expect(effectiveSteps(ideogram, false).value.default).toBe(12);
    expect(effectiveSteps(ideogram, true).value.max).toBeGreaterThanOrEqual(2);
    expect(effectiveSteps(ideogram, false).value.max).toBe(12);

    const wan = getModel("Wan-AI/Wan2.1-T2V-1.3B-Diffusers");
    expect(effectiveSteps(wan, true).value.default).toBe(4);
    expect(effectiveSteps(wan, false).value.default).toBe(30);
    const wanLoraGuidance = effectiveGuidance(wan, true);
    expect(wanLoraGuidance?.fixed).toBe(1);
    expect(wanLoraGuidance?.disabled).toBe(true);
    const wanPlain = effectiveGuidance(wan, false);
    expect(wanPlain?.disabled).toBeUndefined();
    expect(wanPlain?.value.default).toBe(5);

    const qwen = getModel("unsloth/Qwen-Image-2.1-Turbo-GGUF");
    expect(effectiveGuidance(qwen, false)?.value.label).toBe("True CFG");
    expect(effectiveGuidance(qwen, false)?.disabled).toBeUndefined();
  });

  it("summarises commercial licences", () => {
    expect(commercialLabel(getModel("prism-ml/bonsai-image-ternary-4B-mlx-2bit")).tone).toBe("good");
    expect(commercialLabel(getModel("carlofkl/DreamLite-mobile")).tone).toBe("bad");
    expect(commercialLabel(getModel("Wan-AI/Wan2.1-T2V-1.3B-Diffusers")).tone).toBe("warn");
  });

  it("serialises load descriptors into session keys", () => {
    const base = { modelId: "prism-ml/bonsai-image-ternary-4B-mlx-2bit", placement: "fast" as const };
    expect(sessionKey(base)).toBe("prism-ml/bonsai-image-ternary-4B-mlx-2bit|fast|-|fp32|-");
    expect(sessionKey({ ...base, placement: "low", ggufFile: "a.gguf", halfPrecision: true, useLora: true })).toBe(
      "prism-ml/bonsai-image-ternary-4B-mlx-2bit|low|a.gguf|fp16|lora",
    );
  });
});
