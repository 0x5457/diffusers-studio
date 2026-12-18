import { clamp, randomSeed } from "../lib/format";
import { getAspect, computeDimensions, fitAspectArea } from "./dimensions";
import {
  defaultGguf,
  defaultModelForTask,
  effectiveGuidance,
  effectiveSteps,
  getModel,
  type LoadDescriptor,
  type ModelSpec,
} from "./catalog";
import type { EditJob, GenerationJob, ImageJob, MusicJob, UpscaleJob, VideoJob } from "./runner";
import type { GalleryItem, Placement, StoredInputImage, TaskId } from "./types";

export interface InputPicture {
  id: string;
  name: string;
  blob: Blob;
  previewUrl: string;
  width: number;
  height: number;
  imageData: ImageData;
}

export interface ImageFormState {
  prompt: string;
  aspect: string;
  base: number;
  steps: number;
  seed: number;
  seedLocked: boolean;
  ggufFile?: string;
  placement: Placement;
  useLora: boolean;
}

export interface EditFormState {
  prompt: string;
  negativePrompt: string;
  aspect: string;
  base: number;
  steps: number;
  guidance: number;
  seed: number;
  seedLocked: boolean;
  ggufFile?: string;
  placement: Placement;
  livePreview: boolean;
  loraScale: number;
  useLora: boolean;
}

export interface UpscaleFormState {
  scale: 1 | 2 | 4;
  creativity: number;
  overlap: number;
  placement: Placement;
}

export interface VideoFormState {
  prompt: string;
  negativePrompt: string;
  sizeId: string;
  frames: number;
  steps: number;
  guidance: number;
  seed: number;
  seedLocked: boolean;
  useLora: boolean;
  cache: boolean;
  halfPrecision: boolean;
  placement: Placement;
}

export interface MusicFormState {
  prompt: string;
  lyrics: string;
  duration: number;
  autoBpm: boolean;
  bpm: number;
  keyscale: string;
  timesignature: string;
  language: string;
  steps: number;
  shift: number;
  seed: number;
  seedLocked: boolean;
  placement: Placement;
}

export interface FormsState {
  modelByTask: Record<TaskId, string>;
  image: ImageFormState;
  edit: EditFormState;
  upscale: UpscaleFormState;
  video: VideoFormState;
  music: MusicFormState;
  editImages: InputPicture[];
  upscaleImage: InputPicture | null;
  tokens: Record<string, string>;
}

function nearestOption(value: number, options: number[], fallback: number): number {
  if (!options.length) return fallback;
  return options.reduce((best, cur) => (Math.abs(cur - value) < Math.abs(best - value) ? cur : best), options[0]!);
}

export function defaultImageForm(model: ModelSpec): ImageFormState {
  const useLora = model.lora?.mode === "toggle" ? model.lora.defaultOn : false;
  return {
    prompt: "",
    aspect: "1:1",
    base: model.dimensions.default,
    steps: effectiveSteps(model, useLora).value.default,
    seed: randomSeed(),
    seedLocked: false,
    ggufFile: defaultGguf(model),
    placement: model.defaultPlacement,
    useLora,
  };
}

export function defaultEditForm(model: ModelSpec): EditFormState {
  const useLora = model.lora?.defaultOn ?? false;
  return {
    prompt: "",
    negativePrompt: "",
    aspect: "1:1",
    base: model.dimensions.default,
    steps: effectiveSteps(model, useLora).value.default,
    guidance: effectiveGuidance(model, useLora)?.value.default ?? 1,
    seed: randomSeed(),
    seedLocked: false,
    ggufFile: defaultGguf(model),
    placement: model.defaultPlacement,
    livePreview: model.livePreview ?? false,
    loraScale: 1,
    useLora,
  };
}

export function defaultUpscaleForm(model: ModelSpec): UpscaleFormState {
  return { scale: 2, creativity: 4, overlap: 0.25, placement: model.defaultPlacement };
}

export function defaultVideoForm(model: ModelSpec): VideoFormState {
  const useLora = model.lora?.defaultOn ?? false;
  return {
    prompt: "",
    negativePrompt: "",
    sizeId: model.video?.sizes[0]?.id ?? "",
    frames: model.video?.defaultFrames ?? 33,
    steps: effectiveSteps(model, useLora).value.default,
    guidance: model.lora?.mode === "toggle" && useLora ? (model.lora.guidance ?? 1) : (model.guidance?.default ?? 5),
    seed: randomSeed(),
    seedLocked: false,
    useLora,
    cache: false,
    halfPrecision: model.supportsHalf ?? false,
    placement: model.defaultPlacement,
  };
}

export function defaultMusicForm(model: ModelSpec): MusicFormState {
  return {
    prompt: "",
    lyrics: "",
    duration: 60,
    autoBpm: true,
    bpm: 90,
    keyscale: "",
    timesignature: "4",
    language: "en",
    steps: model.steps.default,
    shift: 3,
    seed: randomSeed(),
    seedLocked: false,
    placement: model.defaultPlacement,
  };
}

export function createDefaultForms(): FormsState {
  const imageModel = defaultModelForTask("image");
  const editModel = defaultModelForTask("edit");
  const upscaleModel = defaultModelForTask("upscale");
  const videoModel = defaultModelForTask("video");
  const musicModel = defaultModelForTask("music");
  return {
    modelByTask: {
      image: imageModel.id,
      edit: editModel.id,
      upscale: upscaleModel.id,
      video: videoModel.id,
      music: musicModel.id,
    },
    image: defaultImageForm(imageModel),
    edit: defaultEditForm(editModel),
    upscale: defaultUpscaleForm(upscaleModel),
    video: defaultVideoForm(videoModel),
    music: defaultMusicForm(musicModel),
    editImages: [],
    upscaleImage: null,
    tokens: {},
  };
}

/** Reset the model-dependent fields of a task when the user picks another checkpoint. */
export function formsForModelSwitch(state: FormsState, task: TaskId, modelId: string): Partial<FormsState> {
  const model = getModel(modelId);
  const modelByTask = { ...state.modelByTask, [task]: modelId };
  switch (task) {
    case "image": {
      const useLora = model.lora?.mode === "toggle" ? model.lora.defaultOn : false;
      return {
        modelByTask,
        image: {
          ...state.image,
          base: nearestOption(state.image.base, model.dimensions.options, model.dimensions.default),
          steps: effectiveSteps(model, useLora).value.default,
          ggufFile: defaultGguf(model),
          placement: model.defaultPlacement,
          useLora,
        },
      };
    }
    case "edit": {
      const useLora = model.lora?.defaultOn ?? false;
      return {
        modelByTask,
        edit: {
          ...state.edit,
          base: nearestOption(state.edit.base, model.dimensions.options, model.dimensions.default),
          steps: effectiveSteps(model, useLora).value.default,
          guidance: effectiveGuidance(model, useLora)?.value.default ?? 1,
          ggufFile: defaultGguf(model),
          placement: model.defaultPlacement,
          useLora,
          livePreview: model.livePreview ?? false,
          loraScale: 1,
        },
      };
    }
    case "upscale":
      return { modelByTask, upscale: { ...state.upscale, placement: model.defaultPlacement } };
    case "video": {
      const useLora = model.lora?.mode === "toggle" ? model.lora.defaultOn : false;
      return { modelByTask, video: { ...defaultVideoForm(model), prompt: state.video.prompt, negativePrompt: state.video.negativePrompt, useLora } };
    }
    case "music":
      return {
        modelByTask,
        music: { ...state.music, steps: model.steps.default, placement: model.defaultPlacement },
      };
    default:
      return { modelByTask };
  }
}

export function descriptorForImage(state: FormsState): LoadDescriptor {
  const model = getModel(state.modelByTask.image);
  const useLora = model.lora?.mode === "toggle" ? state.image.useLora : undefined;
  return {
    modelId: model.id,
    placement: state.image.placement,
    ggufFile: model.gguf ? (state.image.ggufFile ?? defaultGguf(model)) : undefined,
    useLora,
  };
}

export function descriptorForEdit(state: FormsState): LoadDescriptor {
  const model = getModel(state.modelByTask.edit);
  return {
    modelId: model.id,
    placement: state.edit.placement,
    ggufFile: model.gguf ? (state.edit.ggufFile ?? defaultGguf(model)) : undefined,
    useLora: model.lora?.mode === "toggle" ? state.edit.useLora : undefined,
  };
}

export function descriptorForUpscale(state: FormsState): LoadDescriptor {
  const model = getModel(state.modelByTask.upscale);
  return {
    modelId: model.id,
    placement: state.upscale.placement,
    ggufFile: defaultGguf(model),
  };
}

export function descriptorForVideo(state: FormsState): LoadDescriptor {
  const model = getModel(state.modelByTask.video);
  return {
    modelId: model.id,
    placement: state.video.placement,
    halfPrecision: model.supportsHalf ? state.video.halfPrecision : undefined,
    useLora: model.lora?.mode === "toggle" ? state.video.useLora : undefined,
  };
}

export function descriptorForMusic(state: FormsState): LoadDescriptor {
  const model = getModel(state.modelByTask.music);
  return { modelId: model.id, placement: state.music.placement };
}

export function descriptorForTask(state: FormsState, task: TaskId): LoadDescriptor {
  switch (task) {
    case "image":
      return descriptorForImage(state);
    case "edit":
      return descriptorForEdit(state);
    case "upscale":
      return descriptorForUpscale(state);
    case "video":
      return descriptorForVideo(state);
    case "music":
      return descriptorForMusic(state);
  }
}

/** Output dimensions for a task's current form, used by both the UI and the request builder. */
export function previewDimensionsForTask(state: FormsState, task: TaskId): { width: number; height: number } | null {
  if (task === "image") {
    const model = getModel(state.modelByTask.image);
    return computeDimensions(getAspect(state.image.aspect), { base: state.image.base, ...model.dimensions });
  }
  if (task === "edit") {
    const model = getModel(state.modelByTask.edit);
    const last = state.editImages.at(-1);
    if (state.edit.aspect === "match" && last) {
      return fitAspectArea(state.edit.base * state.edit.base, last.width / last.height, model.dimensions.multiple, model.dimensions.min, model.dimensions.max);
    }
    return computeDimensions(getAspect(state.edit.aspect === "match" ? "1:1" : state.edit.aspect), {
      base: state.edit.base,
      ...model.dimensions,
    });
  }
  if (task === "upscale") {
    const pic = state.upscaleImage;
    if (!pic) return null;
    return { width: Math.round(pic.width * state.upscale.scale), height: Math.round(pic.height * state.upscale.scale) };
  }
  if (task === "video") {
    const model = getModel(state.modelByTask.video);
    const size = model.video?.sizes.find((s) => s.id === state.video.sizeId) ?? model.video?.sizes[0];
    return size ? { width: size.width, height: size.height } : null;
  }
  return null;
}

export interface BuiltRequest {
  task: TaskId;
  model: ModelSpec;
  descriptor: LoadDescriptor;
  token?: string;
  seed: number;
  job: GenerationJob;
  prompt?: string;
  negativePrompt?: string;
  lyrics?: string;
  params: Record<string, unknown>;
  input: StoredInputImage | null;
}

export type BuildResult = { ok: true; request: BuiltRequest } | { ok: false; error: string };

function stripUndefined(record: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined));
}

export function buildRequest(state: FormsState, task: TaskId): BuildResult {
  switch (task) {
    case "image": {
      const form = state.image;
      const model = getModel(state.modelByTask.image);
      const prompt = form.prompt.trim();
      if (!prompt) return { ok: false, error: "Write a prompt first — or pick an idea to get started." };
      const useLora = model.lora?.mode === "toggle" ? form.useLora : false;
      const token = state.tokens[model.id]?.trim();
      if (model.gated && !token) {
        return { ok: false, error: `${model.name} is gated. Accept its licence on Hugging Face and paste a read token in Model options.` };
      }
      const descriptor = descriptorForImage(state);
      const dims = computeDimensions(getAspect(form.aspect), { base: form.base, ...model.dimensions });
      const range = effectiveSteps(model, useLora).value;
      const steps = clamp(Math.round(form.steps), range.min, range.max);
      const job: ImageJob = { task: "image", prompt, width: dims.width, height: dims.height, steps, seed: form.seed };
      return {
        ok: true,
        request: {
          task,
          model,
          descriptor,
          token,
          seed: form.seed,
          job,
          prompt,
          params: stripUndefined({
            aspect: form.aspect,
            base: form.base,
            width: dims.width,
            height: dims.height,
            steps,
            ggufFile: descriptor.ggufFile,
            placement: form.placement,
            useLora: model.lora?.mode === "toggle" ? useLora : undefined,
          }),
          input: null,
        },
      };
    }
    case "edit": {
      const form = state.edit;
      const model = getModel(state.modelByTask.edit);
      const prompt = form.prompt.trim();
      if (!prompt) {
        return {
          ok: false,
          error: state.editImages.length
            ? "Describe how to change the picture — refer to it as “Picture 1”."
            : "Write a prompt, or add reference pictures and describe how to change them.",
        };
      }
      const useLora = model.lora?.mode === "always" ? true : model.lora?.mode === "toggle" ? form.useLora : false;
      const descriptor = descriptorForEdit(state);
      const last = state.editImages.at(-1);
      let width: number;
      let height: number;
      if (form.aspect === "match" && last) {
        const fitted = fitAspectArea(form.base * form.base, last.width / last.height, model.dimensions.multiple, model.dimensions.min, model.dimensions.max);
        width = fitted.width;
        height = fitted.height;
      } else {
        const dims = computeDimensions(getAspect(form.aspect === "match" ? "1:1" : form.aspect), { base: form.base, ...model.dimensions });
        width = dims.width;
        height = dims.height;
      }
      const range = effectiveSteps(model, useLora).value;
      const steps = clamp(Math.round(form.steps), range.min, range.max);
      const guidanceSpec = effectiveGuidance(model, useLora);
      const guidance = guidanceSpec && !guidanceSpec.disabled ? clamp(form.guidance, guidanceSpec.value.min, guidanceSpec.value.max) : 1;
      const job: EditJob = {
        task: "edit",
        prompt,
        negativePrompt: guidance > 1 ? form.negativePrompt.trim() : "",
        width,
        height,
        steps,
        guidance,
        loraScale: clamp(form.loraScale, 0, 2),
        livePreview: Boolean(model.livePreview && form.livePreview),
        seed: form.seed,
        images: state.editImages.map((pic) => pic.imageData),
      };
      return {
        ok: true,
        request: {
          task,
          model,
          descriptor,
          token: undefined,
          seed: form.seed,
          job,
          prompt,
          negativePrompt: guidance > 1 ? form.negativePrompt.trim() : "",
          params: stripUndefined({
            aspect: form.aspect,
            base: form.base,
            width,
            height,
            steps,
            guidance,
            ggufFile: descriptor.ggufFile,
            placement: form.placement,
            livePreview: Boolean(model.livePreview && form.livePreview),
            loraScale: model.lora?.scaleSlider ? clamp(form.loraScale, 0, 2) : undefined,
            useLora: model.lora?.mode === "toggle" ? useLora : undefined,
            pictures: state.editImages.length || undefined,
          }),
          input: last ? { blob: last.blob, width: last.width, height: last.height } : null,
        },
      };
    }
    case "upscale": {
      const form = state.upscale;
      const model = getModel(state.modelByTask.upscale);
      const pic = state.upscaleImage;
      if (!pic) return { ok: false, error: "Add a picture to enhance — drop it on the canvas or click to browse." };
      const descriptor = descriptorForUpscale(state);
      const job: UpscaleJob = {
        task: "upscale",
        scale: form.scale,
        creativity: clamp(Math.round(form.creativity), 0, 8),
        overlap: clamp(form.overlap, 0.05, 0.6),
        image: pic.imageData,
      };
      return {
        ok: true,
        request: {
          task,
          model,
          descriptor,
          seed: 0,
          job,
          params: stripUndefined({
            scale: form.scale,
            creativity: job.creativity,
            overlap: Number(job.overlap.toFixed(2)),
            width: Math.round(pic.width * form.scale),
            height: Math.round(pic.height * form.scale),
            placement: form.placement,
            ggufFile: descriptor.ggufFile,
          }),
          input: { blob: pic.blob, width: pic.width, height: pic.height },
        },
      };
    }
    case "video": {
      const form = state.video;
      const model = getModel(state.modelByTask.video);
      const prompt = form.prompt.trim();
      if (!prompt) return { ok: false, error: "Describe the shot, the motion and the camera first." };
      const video = model.video;
      if (!video) return { ok: false, error: "This model does not produce video." };
      const size = video.sizes.find((s) => s.id === form.sizeId) ?? video.sizes[0]!;
      const frameOption = video.frames.find((f) => f.frames === form.frames) ?? video.frames[0]!;
      const useLora = model.lora?.mode === "toggle" ? form.useLora : false;
      const range = effectiveSteps(model, useLora).value;
      const steps = clamp(Math.round(form.steps), range.min, range.max);
      const guidance = useLora && model.lora?.guidance !== undefined ? model.lora.guidance : clamp(form.guidance, 1, 10);
      const descriptor = descriptorForVideo(state);
      const job: VideoJob = {
        task: "video",
        prompt,
        negativePrompt: guidance > 1 ? form.negativePrompt.trim() : "",
        width: size.width,
        height: size.height,
        frames: frameOption.frames,
        steps,
        guidance,
        cache: form.cache,
        seed: form.seed,
      };
      return {
        ok: true,
        request: {
          task,
          model,
          descriptor,
          seed: form.seed,
          job,
          prompt,
          negativePrompt: job.negativePrompt,
          params: stripUndefined({
            sizeId: size.id,
            width: size.width,
            height: size.height,
            frames: frameOption.frames,
            fps: video.fps,
            steps,
            guidance,
            useLora: model.lora?.mode === "toggle" ? useLora : undefined,
            cache: form.cache,
            halfPrecision: model.supportsHalf ? form.halfPrecision : undefined,
            placement: form.placement,
          }),
          input: null,
        },
      };
    }
    case "music": {
      const form = state.music;
      const model = getModel(state.modelByTask.music);
      const prompt = form.prompt.trim();
      if (!prompt) return { ok: false, error: "Describe the genre, instruments and mood first." };
      const range = model.steps;
      const steps = clamp(Math.round(form.steps), range.min, range.max);
      const descriptor = descriptorForMusic(state);
      const job: MusicJob = {
        task: "music",
        prompt,
        lyrics: form.lyrics,
        duration: clamp(Math.round(form.duration), 5, 300),
        bpm: form.autoBpm ? undefined : clamp(Math.round(form.bpm), 30, 300),
        keyscale: form.keyscale || undefined,
        timesignature: form.timesignature,
        language: form.language,
        steps,
        shift: clamp(form.shift, 1, 6),
        seed: form.seed,
      };
      return {
        ok: true,
        request: {
          task,
          model,
          descriptor,
          seed: form.seed,
          job,
          prompt,
          lyrics: form.lyrics,
          params: stripUndefined({
            duration: job.duration,
            bpm: job.bpm ?? "auto",
            keyscale: job.keyscale ?? "auto",
            timesignature: job.timesignature,
            language: job.language,
            steps,
            shift: job.shift,
            placement: form.placement,
          }),
          input: null,
        },
      };
    }
    default:
      return { ok: false, error: "Unknown task" };
  }
}

/** Apply a stored gallery item's settings back onto the forms ("Reuse settings"). */
export function applyItemToForms(state: FormsState, item: GalleryItem): Partial<FormsState> {
  const model = getModel(item.modelId);
  const task = item.task;
  const p = item.params as Record<string, unknown>;
  const seed = typeof item.seed === "number" ? item.seed : randomSeed();
  const num = (key: string, fallback: number) => (typeof p[key] === "number" ? (p[key] as number) : fallback);
  const str = (key: string): string | undefined => (typeof p[key] === "string" ? (p[key] as string) : undefined);
  const bool = (key: string, fallback: boolean) => (typeof p[key] === "boolean" ? (p[key] as boolean) : fallback);
  const placement = (str("placement") as Placement | undefined) ?? model.defaultPlacement;
  const modelByTask = { ...state.modelByTask, [task]: model.id };

  switch (task) {
    case "image": {
      const useLora = model.lora?.mode === "toggle" ? bool("useLora", model.lora.defaultOn) : false;
      return {
        modelByTask,
        image: {
          prompt: item.prompt ?? "",
          aspect: str("aspect") ?? "1:1",
          base: num("base", model.dimensions.default),
          steps: num("steps", effectiveSteps(model, useLora).value.default),
          seed,
          seedLocked: true,
          ggufFile: str("ggufFile") ?? defaultGguf(model),
          placement,
          useLora,
        },
      };
    }
    case "edit": {
      const useLora = model.lora?.mode === "toggle" ? bool("useLora", model.lora.defaultOn) : (model.lora?.defaultOn ?? false);
      const text = model.livePreview ? "match" : "1:1";
      return {
        modelByTask,
        edit: {
          prompt: item.prompt ?? "",
          negativePrompt: item.negativePrompt ?? "",
          aspect: str("aspect") ?? text,
          base: num("base", model.dimensions.default),
          steps: num("steps", effectiveSteps(model, useLora).value.default),
          guidance: num("guidance", effectiveGuidance(model, useLora)?.value.default ?? 1),
          seed,
          seedLocked: true,
          ggufFile: str("ggufFile") ?? defaultGguf(model),
          placement,
          livePreview: bool("livePreview", model.livePreview ?? false),
          loraScale: num("loraScale", 1),
          useLora,
        },
      };
    }
    case "upscale": {
      const scale = num("scale", 2);
      return {
        modelByTask,
        upscale: {
          scale: scale === 1 || scale === 4 ? scale : 2,
          creativity: num("creativity", 4),
          overlap: num("overlap", 0.25),
          placement,
        },
      };
    }
    case "video": {
      const useLora = model.lora?.mode === "toggle" ? bool("useLora", model.lora.defaultOn) : false;
      return {
        modelByTask,
        video: {
          prompt: item.prompt ?? "",
          negativePrompt: item.negativePrompt ?? "",
          sizeId: str("sizeId") ?? model.video?.sizes[0]?.id ?? "",
          frames: num("frames", model.video?.defaultFrames ?? 33),
          steps: num("steps", effectiveSteps(model, useLora).value.default),
          guidance: num("guidance", model.guidance?.default ?? 5),
          seed,
          seedLocked: true,
          useLora,
          cache: bool("cache", false),
          halfPrecision: bool("halfPrecision", model.supportsHalf ?? false),
          placement,
        },
      };
    }
    case "music":
      return {
        modelByTask,
        music: {
          prompt: item.prompt ?? "",
          lyrics: item.lyrics ?? "",
          duration: num("duration", 60),
          autoBpm: p.bpm === "auto" || p.bpm === undefined,
          bpm: typeof p.bpm === "number" ? p.bpm : 90,
          keyscale: str("keyscale") === "auto" ? "" : (str("keyscale") ?? ""),
          timesignature: str("timesignature") ?? "4",
          language: str("language") ?? "en",
          steps: num("steps", model.steps.default),
          shift: num("shift", 3),
          seed,
          seedLocked: true,
          placement,
        },
      };
    default:
      return { modelByTask };
  }
}
