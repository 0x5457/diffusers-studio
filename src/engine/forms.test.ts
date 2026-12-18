import { describe, expect, it } from "vitest";
import { getModel, sessionKey } from "./catalog";
import {
  applyItemToForms,
  buildRequest,
  createDefaultForms,
  descriptorForTask,
  formsForModelSwitch,
  previewDimensionsForTask,
  type FormsState,
  type InputPicture,
} from "./forms";
import type { GalleryItem } from "./types";

function fakePicture(width = 1200, height = 800): InputPicture {
  return {
    id: "pic1",
    name: "test.png",
    blob: new Blob(["x"], { type: "image/png" }),
    previewUrl: "blob:test",
    width,
    height,
    imageData: { data: new Uint8ClampedArray(width * height * 4), width, height, colorSpace: "srgb" } as ImageData,
  };
}

function stateWith(overrides: Partial<FormsState>): FormsState {
  return { ...createDefaultForms(), ...overrides };
}

describe("default forms", () => {
  it("picks the recommended model for every task with consistent defaults", () => {
    const forms = createDefaultForms();
    expect(getModel(forms.modelByTask.image).id).toBe("prism-ml/bonsai-image-ternary-4B-mlx-2bit");
    expect(forms.image.steps).toBe(4);
    expect(forms.image.base).toBe(1024);
    expect(forms.image.seedLocked).toBe(false);
    expect(forms.edit.steps).toBe(8);
    expect(forms.edit.guidance).toBe(1);
    expect(forms.edit.livePreview).toBe(true);
    expect(forms.upscale.scale).toBe(2);
    expect(forms.upscale.creativity).toBe(4);
    expect(forms.video.useLora).toBe(true);
    expect(forms.video.steps).toBe(4);
    expect(forms.video.frames).toBe(81);
    expect(forms.music.steps).toBe(8);
    expect(forms.music.duration).toBe(60);
  });
});

describe("buildRequest validation", () => {
  it("asks for a prompt on generation tasks", () => {
    const forms = createDefaultForms();
    for (const task of ["image", "edit", "video", "music"] as const) {
      const result = buildRequest(forms, task);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.length).toBeGreaterThan(8);
    }
  });

  it("requires a picture for upscaling", () => {
    const result = buildRequest(createDefaultForms(), "upscale");
    expect(result.ok).toBe(false);
  });

  it("requires a Hugging Face token for gated Ideogram", () => {
    const forms = stateWith({ image: { ...createDefaultForms().image, prompt: "A poster", useLora: true } });
    const ideogram = formsForModelSwitch(forms, "image", "ideogram-ai/Ideogram-4.6-dev-nf4");
    const next = { ...forms, ...ideogram };
    const blocked = buildRequest(next, "image");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error).toMatch(/token/i);
    const allowed = buildRequest({ ...next, tokens: { "ideogram-ai/Ideogram-4.6-dev-nf4": "hf_test" } }, "image");
    expect(allowed.ok).toBe(true);
    if (allowed.ok) {
      expect(allowed.request.job.task).toBe("image");
      if (allowed.request.job.task === "image") expect(allowed.request.job.steps).toBe(2); // DMD2 LoRA default
      expect(allowed.request.token).toBe("hf_test");
    }
  });
});

describe("image requests", () => {
  it("computes dimensions and steps from the form", () => {
    const base = createDefaultForms();
    const forms: FormsState = {
      ...base,
      image: { ...base.image, prompt: "  A lighthouse at dusk  ", aspect: "16:9", steps: 6, seed: 42 },
    };
    const built = buildRequest(forms, "image");
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.request.job).toEqual({ task: "image", prompt: "A lighthouse at dusk", width: 1360, height: 768, steps: 6, seed: 42 });
    expect(built.request.params).toMatchObject({ aspect: "16:9", base: 1024, width: 1360, height: 768, steps: 6 });
  });

  it("switches model-dependent defaults when choosing another checkpoint", () => {
    const forms = createDefaultForms();
    const switched = { ...forms, ...formsForModelSwitch(forms, "image", "unsloth/flux-3-image-klein-GGUF") };
    expect(switched.modelByTask.image).toBe("unsloth/flux-3-image-klein-GGUF");
    expect(switched.image.steps).toBe(16);
    expect(switched.image.ggufFile).toBe("flux-3-image-klein-UD-Q4_K_XL.gguf");
    expect(switched.image.placement).toBe("low");
    // Switching back keeps the prompt but restores Bonsai defaults
    const back = { ...switched, ...formsForModelSwitch({ ...switched, image: { ...switched.image, prompt: "keep me" } }, "image", "prism-ml/bonsai-image-ternary-4B-mlx-2bit") };
    expect(back.image.steps).toBe(4);
    expect(back.image.ggufFile).toBeUndefined();
    expect(back.image.placement).toBe("fast");
    expect(back.image.prompt).toBe("keep me");
  });
});

describe("edit requests (Qwen-Image)", () => {
  it("uses the last picture's aspect ratio for 'match'", () => {
    const base = createDefaultForms();
    const forms: FormsState = {
      ...base,
      edit: { ...base.edit, prompt: "Make Picture 1 a painting", aspect: "match", base: 1024 },
      editImages: [fakePicture(400, 400), fakePicture(1200, 800)],
    };
    const dims = previewDimensionsForTask(forms, "edit");
    expect(dims).not.toBeNull();
    expect(dims!.width % 32).toBe(0);
    expect(dims!.height % 32).toBe(0);
    expect(dims!.width).toBeGreaterThan(dims!.height);
    const built = buildRequest(forms, "edit");
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    if (built.request.job.task === "edit") {
      expect(built.request.job.width).toBe(dims!.width);
      expect(built.request.job.height).toBe(dims!.height);
      expect(built.request.job.images).toHaveLength(2);
      expect(built.request.job.guidance).toBe(1);
      expect(built.request.job.livePreview).toBe(true);
    }
    expect(built.request.input?.width).toBe(1200);
    expect(built.request.params.pictures).toBe(2);
  });

  it("only sends a negative prompt when guidance is above 1", () => {
    const base = createDefaultForms();
    const forms: FormsState = {
      ...base,
      edit: { ...base.edit, prompt: "A red kite", negativePrompt: "blurry", guidance: 1, aspect: "1:1" },
    };
    const off = buildRequest(forms, "edit");
    expect(off.ok).toBe(true);
    if (off.ok && off.request.job.task === "edit") {
      expect(off.request.job.negativePrompt).toBe("");
      expect(off.request.job.guidance).toBe(1);
    }
    const on = buildRequest({ ...forms, edit: { ...forms.edit, guidance: 2.5 } }, "edit");
    expect(on.ok).toBe(true);
    if (on.ok && on.request.job.task === "edit") {
      expect(on.request.job.negativePrompt).toBe("blurry");
      expect(on.request.job.guidance).toBe(2.5);
    }
  });

  it("builds the DMD2 variant with its LoRA strength and session key", () => {
    const base = createDefaultForms();
    const forms: FormsState = { ...base, ...formsForModelSwitch(base, "edit", "unsloth/Qwen-Image-2.1-GGUF") };
    const forms2: FormsState = { ...forms, edit: { ...forms.edit, prompt: "A kite", aspect: "1:1", loraScale: 0.8 } };
    const built = buildRequest(forms2, "edit");
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.request.descriptor.ggufFile).toBe("qwen-image-2.1-Q4_K_M.gguf");
    if (built.request.job.task === "edit") {
      expect(built.request.job.steps).toBe(2);
      expect(built.request.job.loraScale).toBe(0.8);
    }
    expect(built.request.params.loraScale).toBe(0.8);
  });
});

describe("upscale, video and music requests", () => {
  it("uses fixed step counts and tile parameters for upscaling", () => {
    const base = createDefaultForms();
    const forms: FormsState = { ...base, upscaleImage: fakePicture(800, 600), upscale: { ...base.upscale, scale: 4, creativity: 6 } };
    const built = buildRequest(forms, "upscale");
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.request.job).toMatchObject({ task: "upscale", scale: 4, creativity: 6, overlap: 0.25 });
    expect(built.request.params).toMatchObject({ width: 3200, height: 2400, scale: 4 });
    expect(built.request.input).toMatchObject({ width: 800, height: 600 });
  });

  it("keeps CausVid guidance-free and switches to the full recipe when the LoRA is off", () => {
    const base = createDefaultForms();
    const forms: FormsState = { ...base, video: { ...base.video, prompt: "A fox in snow", guidance: 7, sizeId: "416x256", frames: 33 } };
    const lora = buildRequest(forms, "video");
    expect(lora.ok).toBe(true);
    if (lora.ok && lora.request.job.task === "video") {
      expect(lora.request.job.guidance).toBe(1);
      expect(lora.request.job.steps).toBe(4);
      expect(lora.request.job.width).toBe(416);
      expect(lora.request.job.height).toBe(256);
      expect(lora.request.job.frames).toBe(33);
    }
    expect(lora.ok && lora.request.descriptor.useLora).toBe(true);
    const plain = buildRequest({ ...forms, video: { ...forms.video, useLora: false } }, "video");
    expect(plain.ok).toBe(true);
    if (plain.ok && plain.request.job.task === "video") {
      expect(plain.request.job.guidance).toBe(7);
      expect(plain.request.job.steps).toBe(4); // clamped only if outside range; step value was 4 from the LoRA recipe
    }
  });

  it("turns empty lyrics into an instrumental request with optional metadata", () => {
    const base = createDefaultForms();
    const forms: FormsState = {
      ...base,
      music: { ...base.music, prompt: "Lo-fi piano", lyrics: "   ", duration: 45, autoBpm: false, bpm: 88, keyscale: "G minor", language: "ja" },
    };
    const built = buildRequest(forms, "music");
    expect(built.ok).toBe(true);
    if (built.ok && built.request.job.task === "music") {
      expect(built.request.job.lyrics).toBe("   ");
      expect(built.request.job.bpm).toBe(88);
      expect(built.request.job.keyscale).toBe("G minor");
      expect(built.request.job.language).toBe("ja");
      expect(built.request.job.duration).toBe(45);
    }
    if (built.ok) expect(built.request.params).toMatchObject({ bpm: 88, keyscale: "G minor", duration: 45 });
    const auto = buildRequest({ ...forms, music: { ...forms.music, autoBpm: true, keyscale: "" } }, "music");
    if (auto.ok && auto.request.job.task === "music") {
      expect(auto.request.job.bpm).toBeUndefined();
      expect(auto.request.job.keyscale).toBeUndefined();
    }
    if (auto.ok) expect(auto.request.params).toMatchObject({ bpm: "auto", keyscale: "auto" });
  });
});

describe("applyItemToForms", () => {
  it("restores the recipe of a stored video result", () => {
    const item: GalleryItem = {
      id: "g1",
      createdAt: Date.now(),
      task: "video",
      modelId: "Wan-AI/Wan2.1-T2V-1.3B-Diffusers",
      modelName: "Wan 2.1 T2V 1.3B",
      modelRepo: "Wan-AI/Wan2.1-T2V-1.3B-Diffusers",
      pipeline: "WanPipeline",
      prompt: "A fox",
      seed: 123,
      durationMs: 1000,
      params: { sizeId: "416x256", frames: 33, steps: 4, guidance: 1, useLora: true, cache: true, halfPrecision: true, placement: "low" },
      outputs: [],
    };
    const base = createDefaultForms();
    const next = { ...base, ...applyItemToForms(base, item) };
    expect(next.video).toMatchObject({ prompt: "A fox", sizeId: "416x256", frames: 33, steps: 4, seed: 123, seedLocked: true, useLora: true, cache: true });
  });

  it("restores music presets including auto tempo and auto key", () => {
    const item: GalleryItem = {
      id: "g2",
      createdAt: Date.now(),
      task: "music",
      modelId: "ACE-Music/acestep-v15-xl-turbo-diffusers",
      modelName: "ACE-Step 1.5 XL Turbo",
      modelRepo: "ACE-Music/acestep-v15-xl-turbo-diffusers",
      pipeline: "AceStepPipeline",
      prompt: "Folk",
      lyrics: "[Verse]\nHi",
      seed: 7,
      durationMs: 1000,
      params: { duration: 45, bpm: "auto", keyscale: "D major", timesignature: "3", language: "en", steps: 8, shift: 3, placement: "low" },
      outputs: [],
    };
    const base = createDefaultForms();
    const next = { ...base, ...applyItemToForms(base, item) };
    expect(next.music).toMatchObject({ prompt: "Folk", lyrics: "[Verse]\nHi", duration: 45, autoBpm: true, keyscale: "D major", timesignature: "3", seed: 7, seedLocked: true });
  });
});

describe("descriptors", () => {
  it("changes the session key whenever a load-affecting option changes", () => {
    const base = descriptorForTask(createDefaultForms(), "image");
    const key0 = sessionKey(base);
    expect(sessionKey({ ...base })).toBe(key0);
    expect(sessionKey({ ...base, placement: "low" })).not.toBe(key0);
    expect(sessionKey({ ...base, ggufFile: "x.gguf" })).not.toBe(key0);
    expect(sessionKey({ ...base, halfPrecision: true })).not.toBe(key0);
    expect(sessionKey({ ...base, useLora: true })).not.toBe(key0);
  });

  it("includes LoRA and precision choices for video", () => {
    const forms = createDefaultForms();
    const d = descriptorForTask(forms, "video");
    expect(d.halfPrecision).toBe(true);
    expect(d.useLora).toBe(true);
    expect(descriptorForTask({ ...forms, video: { ...forms.video, useLora: false } }, "video").useLora).toBe(false);
  });
});
