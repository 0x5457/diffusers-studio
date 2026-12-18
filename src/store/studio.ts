import { create } from "zustand";
import { defaultGguf, effectiveGuidance, effectiveSteps, findModel, getModel, MODELS, sessionKey, type LoadDescriptor } from "../engine/catalog";
import {
  applyItemToForms,
  buildRequest,
  createDefaultForms,
  descriptorForTask,
  formsForModelSwitch,
  type EditFormState,
  type FormsState,
  type ImageFormState,
  type InputPicture,
  type MusicFormState,
  type UpscaleFormState,
  type VideoFormState,
} from "../engine/forms";
import { detectGpu, type GpuInfo } from "../engine/gpu";
import { LoadProgressTracker, type LoadSnapshot } from "../engine/progress";
import { engine } from "../engine/runner";
import type { AvailabilityState, GalleryItem, GenerationRecord, TaskId } from "../engine/types";
import { loadDiffusers } from "../lib/diffusers";
import { blobToImageData, loadPictureFile } from "../lib/image";
import { clamp, errorMessage, formatElapsed, isAbortError, randomSeed, uid } from "../lib/format";
import { useGalleryStore } from "./gallery";
import { navigateTo, paths } from "../lib/router";
import { toast } from "./toasts";

export type View = "studio" | "gallery" | "models" | "benchmarks" | "storage" | "notfound";

export interface PipelineState {
  status: "idle" | "loading" | "ready" | "generating";
  loaded: { modelId: string; sessionKey: string; descriptor: LoadDescriptor } | null;
  loading: { modelId: string; descriptor: LoadDescriptor } | null;
  load: LoadSnapshot | null;
  error: string | null;
}

export interface GeneratingState {
  task: TaskId;
  modelId: string;
  phase: "loading" | "running" | "saving";
  stage: string;
  stageLabel: string;
  step: number | null;
  totalSteps: number | null;
  /** 0..1 when known. */
  percent: number | null;
  startedAt: number;
  detail: string | null;
  notice: string | null;
  previewUrl: string | null;
  seed: number;
}

interface StudioStore extends FormsState {
  view: View;
  activeTask: TaskId;
  gpu: GpuInfo | null;
  gpuChecked: boolean;
  onboardingOpen: boolean;
  initialized: boolean;
  pipeline: PipelineState;
  generating: GeneratingState | null;
  abort: AbortController | null;
  resultsByTask: Partial<Record<TaskId, GenerationRecord>>;
  availability: Record<string, AvailabilityState>;

  init: () => Promise<void>;
  dismissOnboarding: () => void;
  showOnboarding: () => void;
  setView: (view: View) => void;
  setTask: (task: TaskId) => void;
  openTask: (task: TaskId) => void;
  setModel: (task: TaskId, modelId: string) => void;
  setToken: (modelId: string, token: string) => void;

  patchImage: (patch: Partial<ImageFormState>) => void;
  patchEdit: (patch: Partial<EditFormState>) => void;
  patchUpscale: (patch: Partial<UpscaleFormState>) => void;
  patchVideo: (patch: Partial<VideoFormState>) => void;
  patchMusic: (patch: Partial<MusicFormState>) => void;
  setSeed: (task: TaskId, seed: number) => void;
  randomizeSeed: (task: TaskId) => void;
  patchForTaskSeedLock: (task: TaskId, locked: boolean) => void;

  addEditImages: (files: File[]) => Promise<void>;
  removeEditImage: (id: string) => void;
  clearEditImages: () => void;
  setUpscalePicture: (file: File) => Promise<void>;
  clearUpscalePicture: () => void;
  sendImageToTask: (blob: Blob, target: "edit" | "upscale") => Promise<void>;

  generate: () => void;
  generateVariation: () => void;
  loadOnly: () => Promise<void>;
  cancel: () => void;
  disposeLoaded: () => Promise<void>;

  checkModelAvailability: (modelId: string, force?: boolean) => Promise<void>;
  checkAvailableModels: () => Promise<void>;
  reuseItem: (item: GalleryItem) => Promise<void>;
}

const EMPTY_PIPELINE: PipelineState = { status: "idle", loaded: null, loading: null, load: null, error: null };
const ONBOARDED_KEY = "diffusers-studio:onboarded";

export function stageLabelFor(task: TaskId, stage: string, step?: number, total?: number): string {
  switch (stage) {
    case "text_encoder":
      return task === "music" ? "Reading the style prompt" : "Reading the prompt";
    case "vae_encoder":
      return task === "upscale" ? "Encoding the picture" : "Encoding reference pictures";
    case "vision_encoder":
      return "Looking at the pictures";
    case "condition_encoder":
      return "Reading lyrics & metadata";
    case "transformer":
    case "unet":
      return task === "music" ? "Preparing the audio model" : "Preparing the denoiser";
    case "denoise":
      if (task === "upscale") return "Enhancing tiles";
      if (task === "music") return "Arranging the track";
      if (task === "video") return "Diffusing frames";
      return "Denoising";
    case "vae":
      if (task === "music") return "Rendering 48 kHz audio";
      if (task === "video") return "Decoding video frames";
      return "Decoding pixels";
    case "preview":
      return "Loading the preview decoder";
    default:
      return typeof step === "number" && typeof total === "number" ? `Step ${step} of ${total}` : "Working";
  }
}

function hasSeed(task: TaskId): boolean {
  return task !== "upscale";
}

function seedLockedFor(state: FormsState, task: TaskId): boolean {
  switch (task) {
    case "image":
      return state.image.seedLocked;
    case "edit":
      return state.edit.seedLocked;
    case "video":
      return state.video.seedLocked;
    case "music":
      return state.music.seedLocked;
    default:
      return true;
  }
}

function withSeed(state: FormsState, task: TaskId, seed: number): Partial<FormsState> {
  switch (task) {
    case "image":
      return { image: { ...state.image, seed } };
    case "edit":
      return { edit: { ...state.edit, seed } };
    case "video":
      return { video: { ...state.video, seed } };
    case "music":
      return { music: { ...state.music, seed } };
    default:
      return {};
  }
}

export function isDeviceFailure(message: string): boolean {
  return /lost its device|instance reference|out of memory|oom|vkallocatememory|device.*lost|context lost|device is lost/i.test(message);
}

function errorHint(message: string): string {
  if (isDeviceFailure(message) || /exceeds|too large|allocation/i.test(message)) {
    return " Tip: switch to Low VRAM in Model options (or let the studio do it), try a smaller size or fewer frames, eject & reload the model, or choose a smaller GGUF quant.";
  }
  if (/401|403|token|gated|unauthor|licen[cs]e|access/i.test(message)) {
    return " Tip: make sure you accepted the model licence on Hugging Face and that your read token has access.";
  }
  if (/fetch|network|load failed|failed to fetch|stalled/i.test(message)) {
    return " Tip: check your connection to huggingface.co, then try again — downloaded ranges are cached and resume automatically.";
  }
  return "";
}

function taskNoun(task: TaskId): string {
  if (task === "music") return "Track";
  if (task === "video") return "Video";
  if (task === "upscale") return "Upscaled image";
  return "Image";
}

export const useStudioStore = create<StudioStore>((set, get) => ({
  ...createDefaultForms(),
  view: "studio",
  activeTask: "image",
  gpu: null,
  gpuChecked: false,
  onboardingOpen: false,
  initialized: false,
  pipeline: EMPTY_PIPELINE,
  generating: null,
  abort: null,
  resultsByTask: {},
  availability: {},

  init: async () => {
    if (get().initialized) return;
    set({ initialized: true });
    try {
      const onboarded = window.localStorage.getItem(ONBOARDED_KEY) === "1";
      if (!onboarded) set({ onboardingOpen: true });
    } catch {
      set({ onboardingOpen: true });
    }
    void useGalleryStore.getState().init();
    const gpu = await detectGpu();
    set({ gpu, gpuChecked: true });
    if (gpu.adapterAvailable && !gpu.shaderF16) set((s) => ({ video: { ...s.video, halfPrecision: false } }));
  },

  dismissOnboarding: () => {
    try {
      window.localStorage.setItem(ONBOARDED_KEY, "1");
    } catch {
      // ignore storage failures
    }
    set({ onboardingOpen: false });
  },

  showOnboarding: () => set({ onboardingOpen: true }),

  setView: (view) => {
    if (view === "studio") {
      const task = get().activeTask;
      set({ view: "studio" });
      navigateTo(paths.studio(task));
      return;
    }
    set({ view });
    if (view === "notfound") return;
    navigateTo(view === "gallery" ? paths.gallery : view === "models" ? paths.models : view === "storage" ? paths.storage : paths.benchmarks);
  },

  setTask: (task) => set({ activeTask: task }),

  openTask: (task) => {
    set({ activeTask: task, view: "studio" });
    navigateTo(paths.studio(task));
  },

  setModel: (task, modelId) => {
    if (!findModel(modelId)) return;
    if (get().modelByTask[task] === modelId) return;
    set((s) => formsForModelSwitch(s, task, modelId) as Partial<StudioStore>);
  },

  setToken: (modelId, token) => set((s) => ({ tokens: { ...s.tokens, [modelId]: token } })),

  patchImage: (patch) =>
    set((s) => {
      const model = getModel(s.modelByTask.image);
      const next: ImageFormState = { ...s.image, ...patch };
      if (patch.useLora !== undefined && model.lora?.mode === "toggle") {
        next.steps = effectiveSteps(model, patch.useLora).value.default;
      }
      return { image: next };
    }),

  patchEdit: (patch) =>
    set((s) => {
      const model = getModel(s.modelByTask.edit);
      const next: EditFormState = { ...s.edit, ...patch };
      if (patch.useLora !== undefined && model.lora?.mode === "toggle") {
        next.steps = effectiveSteps(model, patch.useLora).value.default;
        const g = effectiveGuidance(model, patch.useLora);
        if (g) next.guidance = g.fixed ?? g.value.default;
      }
      return { edit: next };
    }),

  patchUpscale: (patch) => set((s) => ({ upscale: { ...s.upscale, ...patch } })),

  patchVideo: (patch) =>
    set((s) => {
      const model = getModel(s.modelByTask.video);
      const next: VideoFormState = { ...s.video, ...patch };
      if (patch.useLora !== undefined && model.lora?.mode === "toggle") {
        next.steps = effectiveSteps(model, patch.useLora).value.default;
        next.guidance = patch.useLora ? (model.lora.guidance ?? model.guidance?.default ?? 1) : (model.guidance?.default ?? 5);
        if (patch.useLora) next.negativePrompt = next.negativePrompt;
      }
      return { video: next };
    }),

  patchMusic: (patch) => set((s) => ({ music: { ...s.music, ...patch } })),

  setSeed: (task, seed) => set((s) => withSeed(s, task, Math.max(0, Math.floor(seed))) as Partial<StudioStore>),

  randomizeSeed: (task) => set((s) => withSeed(s, task, randomSeed()) as Partial<StudioStore>),

  patchForTaskSeedLock: (task, locked) =>
    set((s) => {
      switch (task) {
        case "image":
          return { image: { ...s.image, seedLocked: locked } };
        case "edit":
          return { edit: { ...s.edit, seedLocked: locked } };
        case "video":
          return { video: { ...s.video, seedLocked: locked } };
        case "music":
          return { music: { ...s.music, seedLocked: locked } };
        default:
          return {};
      }
    }),

  addEditImages: async (files) => {
    if (!files.length) return;
    const existing = get().editImages;
    const room = Math.max(0, 4 - existing.length);
    if (room === 0) {
      toast.warning("Picture limit reached", "Qwen-Image handles up to four reference pictures at a time.");
      return;
    }
    const loaded: InputPicture[] = [];
    for (const file of files.slice(0, room)) {
      try {
        loaded.push(await loadPictureFile(file));
      } catch (error) {
        toast.error("Could not add picture", errorMessage(error));
      }
    }
    if (files.length > room) toast.info("Only the first four pictures were kept", "Remove one to add another.");
    if (!loaded.length) return;
    set((s) => {
      const model = getModel(s.modelByTask.edit);
      return {
        editImages: [...s.editImages, ...loaded],
        edit: { ...s.edit, aspect: s.editImages.length === 0 && model.matchInputAspect ? "match" : s.edit.aspect },
      };
    });
  },

  removeEditImage: (id) => {
    const target = get().editImages.find((p) => p.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    set((s) => {
      const editImages = s.editImages.filter((p) => p.id !== id);
      return {
        editImages,
        edit: { ...s.edit, aspect: editImages.length === 0 && s.edit.aspect === "match" ? "1:1" : s.edit.aspect },
      };
    });
  },

  clearEditImages: () => {
    for (const pic of get().editImages) URL.revokeObjectURL(pic.previewUrl);
    set((s) => ({ editImages: [], edit: { ...s.edit, aspect: s.edit.aspect === "match" ? "1:1" : s.edit.aspect } }));
  },

  setUpscalePicture: async (file) => {
    try {
      const pic = await loadPictureFile(file);
      const old = get().upscaleImage;
      if (old) URL.revokeObjectURL(old.previewUrl);
      set({ upscaleImage: pic });
    } catch (error) {
      toast.error("Could not open picture", errorMessage(error));
    }
  },

  clearUpscalePicture: () => {
    const old = get().upscaleImage;
    if (old) URL.revokeObjectURL(old.previewUrl);
    set({ upscaleImage: null });
  },

  sendImageToTask: async (blob, target) => {
    try {
      const decoded = await blobToImageData(blob);
      const pic: InputPicture = {
        id: uid("pic"),
        name: "diffusers-studio.png",
        blob,
        previewUrl: URL.createObjectURL(blob),
        width: decoded.width,
        height: decoded.height,
        imageData: decoded.imageData,
      };
      if (target === "edit") {
        set((s) => {
          const model = getModel(s.modelByTask.edit);
          const overflow = s.editImages.length >= 4 ? s.editImages[0] : null;
          if (overflow) URL.revokeObjectURL(overflow.previewUrl);
          const editImages = [...(overflow ? s.editImages.slice(1) : s.editImages), pic];
          return { editImages, edit: { ...s.edit, aspect: model.matchInputAspect ? "match" : s.edit.aspect }, activeTask: "edit", view: "studio" };
        });
        navigateTo(paths.studio("edit"));
        toast.success("Added to Edit as a reference picture", "Describe the change and mention “Picture 1” in your prompt.");
      } else {
        const old = get().upscaleImage;
        if (old) URL.revokeObjectURL(old.previewUrl);
        set({ upscaleImage: pic, activeTask: "upscale", view: "studio" });
        navigateTo(paths.studio("upscale"));
        toast.success("Ready to upscale", "Pick 1×, 2× or 4× and let Kandinsky add the detail.");
      }
    } catch (error) {
      toast.error("Could not use this image", errorMessage(error));
    }
  },

  generate: () => {
    void executeGeneration(get, set, undefined);
  },

  generateVariation: () => {
    void executeGeneration(get, set, randomSeed());
  },

  loadOnly: async () => {
    await executeLoadOnly(get, set);
  },

  cancel: () => {
    const controller = get().abort;
    if (controller) controller.abort(new DOMException("Cancelled by user", "AbortError"));
  },

  disposeLoaded: async () => {
    const s = get();
    if (s.generating) return;
    const loaded = s.pipeline.loaded;
    if (!loaded && !engine.loaded) return;
    await engine.dispose();
    set({ pipeline: EMPTY_PIPELINE });
    const spec = loaded ? findModel(loaded.modelId) : undefined;
    toast.info("Model ejected", `${spec?.name ?? "The model"} was released from GPU memory.`);
  },

  checkModelAvailability: async (modelId, force = false) => {
    const current = get().availability[modelId];
    if (!force && current && current.status !== "error") return;
    set((s) => ({ availability: { ...s.availability, [modelId]: { status: "checking", checkedAt: Date.now() } } }));
    try {
      const model = getModel(modelId);
      const mod = await loadDiffusers();
      const gguf = defaultGguf(model);
      const result = model.modular
        ? await mod.ModularPipeline.checkAvailability(modelId, gguf ? { gguf_file: gguf } : undefined)
        : await mod.DiffusionPipeline.checkAvailability(modelId, gguf ? { gguf_file: gguf } : undefined);
      set((s) => ({
        availability: {
          ...s.availability,
          [modelId]: result.ok
            ? { status: "ok", checkedAt: Date.now() }
            : { status: "unavailable", reason: result.reason, checkedAt: Date.now() },
        },
      }));
    } catch (error) {
      set((s) => ({
        availability: { ...s.availability, [modelId]: { status: "error", reason: errorMessage(error), checkedAt: Date.now() } },
      }));
    }
  },

  checkAvailableModels: async () => {
    // Check the active model first, then the rest of the catalogue with two workers.
    const active = Object.values(get().modelByTask);
    const rest = MODELS.map((m) => m.id).filter((id) => !active.includes(id));
    const queue = [...active, ...rest].filter((id) => {
      const a = get().availability[id];
      return !a || a.status === "error";
    });
    const worker = async () => {
      for (;;) {
        const next = queue.shift();
        if (!next) return;
        await get().checkModelAvailability(next, true);
      }
    };
    await Promise.all([worker(), worker()]);
  },

  reuseItem: async (item) => {
    const model = findModel(item.modelId);
    if (!model) {
      toast.error("Model not in the catalog", "This result came from a checkpoint that is no longer selectable.");
      return;
    }
    set((s) => ({ ...applyItemToForms(s, item) as Partial<StudioStore>, activeTask: item.task, view: "studio" }));
    navigateTo(paths.studio(item.task));
    if (item.task === "edit" && !item.input) {
      set((s) => ({ edit: { ...s.edit, aspect: s.edit.aspect === "match" ? "1:1" : s.edit.aspect } }));
    }
    if ((item.task === "edit" || item.task === "upscale") && item.input) {
      try {
        const decoded = await blobToImageData(item.input.blob);
        const pic: InputPicture = {
          id: uid("pic"),
          name: "restored-reference.png",
          blob: item.input.blob,
          previewUrl: URL.createObjectURL(item.input.blob),
          width: decoded.width,
          height: decoded.height,
          imageData: decoded.imageData,
        };
        if (item.task === "edit") {
          const old = get().editImages;
          for (const p of old) URL.revokeObjectURL(p.previewUrl);
          set((s) => ({ editImages: [pic], edit: { ...s.edit, aspect: model.matchInputAspect ? "match" : s.edit.aspect } }));
        } else {
          const old = get().upscaleImage;
          if (old) URL.revokeObjectURL(old.previewUrl);
          set({ upscaleImage: pic });
        }
      } catch {
        toast.warning("Settings restored without the picture", "The original reference image could not be restored.");
      }
    }
    toast.success("Settings restored", item.prompt ? `“${item.prompt.slice(0, 72)}${item.prompt.length > 72 ? "…" : ""}”` : "Pick up where you left off.");
  },
}));

type Get = () => StudioStore;
type Set = (partial: Partial<StudioStore> | ((state: StudioStore) => Partial<StudioStore>)) => void;

function withLowPlacement(state: FormsState, task: TaskId): Partial<FormsState> {
  switch (task) {
    case "image":
      return { image: { ...state.image, placement: "low" } };
    case "edit":
      return { edit: { ...state.edit, placement: "low" } };
    case "upscale":
      return { upscale: { ...state.upscale, placement: "low" } };
    case "video":
      return { video: { ...state.video, placement: "low" } };
    case "music":
      return { music: { ...state.music, placement: "low" } };
    default:
      return {};
  }
}

async function executeGeneration(get: Get, set: Set, seedOverride: number | undefined, attempt = 1): Promise<void> {
  const initial = get();
  if (initial.generating) return;
  const task = initial.activeTask;
  const model = getModel(initial.modelByTask[task]);

  // Draw a fresh seed before building the request when the seed is unlocked (or for a variation).
  if (hasSeed(task)) {
    const locked = seedLockedFor(get(), task);
    if (!locked || seedOverride !== undefined) {
      const seed = seedOverride ?? randomSeed();
      set((s) => withSeed(s, task, seed) as Partial<StudioStore>);
    }
  }

  const built = buildRequest(get(), task);
  if (!built.ok) {
    toast.warning("Almost there", built.error);
    return;
  }
  const request = built.request;
  const { descriptor, job } = request;
  const seed = request.seed;
  const key = sessionKey(descriptor);
  const startedAt = performance.now();
  let runStartedAt = startedAt;
  let tracker: LoadProgressTracker | null = null;
  let loadController: AbortController | null = null;
  let runController: AbortController | null = null;
  let previewUrl: string | null = null;
  let phase: "loading" | "running" | "saving" = "running";
  const totalSteps = job.task === "upscale" ? null : job.steps;

  const state0 = get();
  const alreadyLoaded = engine.loaded?.sessionKey === key && state0.pipeline.loaded?.sessionKey === key;

  try {
    if (!alreadyLoaded) {
      phase = "loading";
      loadController = new AbortController();
      tracker = new LoadProgressTracker((snap) => {
        set((s) => ({ pipeline: { ...s.pipeline, load: snap } }));
      });
      set({
        pipeline: { status: "loading", loaded: null, loading: { modelId: model.id, descriptor }, load: tracker.snapshot(), error: null },
        abort: loadController,
        generating: {
          task,
          modelId: model.id,
          phase: "loading",
          stage: "loading",
          stageLabel: "Preparing model",
          step: null,
          totalSteps: null,
          percent: null,
          startedAt,
          detail: null,
          notice: null,
          previewUrl: null,
          seed,
        },
      });
      const activeTracker = tracker;
      try {
        await engine.ensureLoaded(model, descriptor, {
          token: request.token,
          signal: loadController.signal,
          onLoadEvent: (event) => activeTracker.event(event),
          onLoadNote: (message) => activeTracker.note(message),
        });
      } catch (error) {
        if (loadController.signal.aborted || isAbortError(error)) {
          await engine.dispose();
          set({ pipeline: EMPTY_PIPELINE });
          toast.info("Model loading cancelled", "Nothing was kept in GPU memory.");
          return;
        }
        const message = errorMessage(error);
        set({ pipeline: { ...EMPTY_PIPELINE, error: message } });
        toast.error("Could not load the model", `${message}${errorHint(message)}`);
        return;
      }
      if (loadController.signal.aborted) {
        await engine.dispose();
        set({ pipeline: EMPTY_PIPELINE });
        toast.info("Model loading cancelled", "Nothing was kept in GPU memory.");
        return;
      }
    }

    phase = "running";
    runStartedAt = performance.now();
    runController = new AbortController();
    set({
      pipeline: { status: "generating", loaded: { modelId: model.id, sessionKey: key, descriptor }, loading: null, load: null, error: null },
      abort: runController,
      generating: {
        task,
        modelId: model.id,
        phase: "running",
        stage: "starting",
        stageLabel: task === "upscale" ? "Warming up the upscaler" : "Warming up the pipeline",
        step: null,
        totalSteps,
        percent: 0,
        // Sampling clock starts after weights are loaded, so ETAs and recipe time exclude downloads.
        startedAt: runStartedAt,
        detail: null,
        notice: null,
        previewUrl: null,
        seed,
      },
    });

    const result = await engine.run(job, {
      signal: runController.signal,
      onProgress: (p) => {
        set((s) => {
          const g = s.generating;
          if (!g) return {};
          const label = stageLabelFor(task, p.stage, p.step, p.total);
          if (p.stage === "denoise" && typeof p.step === "number" && typeof p.total === "number" && p.total > 0) {
            const fraction = clamp(p.step / p.total, 0, 1);
            return {
              generating: {
                ...g,
                stage: "denoise",
                stageLabel: label,
                step: p.step,
                totalSteps: p.total,
                percent: task === "upscale" && p.step < p.total ? Math.min(0.97, fraction) : fraction,
                detail: p.detail ?? g.detail,
              },
            };
          }
          if (p.stage === "denoise") {
            return { generating: { ...g, stage: "denoise", stageLabel: label, detail: p.detail ?? g.detail } };
          }
          const isDecode = p.stage === "vae";
          return {
            generating: {
              ...g,
              stage: p.stage,
              stageLabel: label,
              detail: p.detail ?? null,
              percent: isDecode ? Math.max(g.percent ?? 0, 1) : g.percent,
              step: isDecode ? null : g.step,
            },
          };
        });
      },
      onPreview: (blob) => {
        const url = URL.createObjectURL(blob);
        const previous = previewUrl;
        previewUrl = url;
        set((s) => (s.generating ? { generating: { ...s.generating, previewUrl: url, notice: null } } : {}));
        if (previous) window.setTimeout(() => URL.revokeObjectURL(previous), 600);
      },
      onNotice: (message) => {
        set((s) => (s.generating ? { generating: { ...s.generating, notice: message } } : {}));
      },
    });

    phase = "saving";
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    set((s) => (s.generating ? { generating: { ...s.generating, phase: "saving", stageLabel: "Saving to gallery", previewUrl: null } } : {}));

    // Recipe time measures sampling + decoding, excluding any first-run weight download.
    const durationMs = performance.now() - runStartedAt;
    const item: GalleryItem = {
      id: uid("gen"),
      createdAt: Date.now(),
      task,
      modelId: model.id,
      modelName: model.name,
      modelRepo: model.id,
      pipeline: model.pipeline,
      prompt: request.prompt,
      negativePrompt: request.negativePrompt || undefined,
      lyrics: task === "music" ? (request.lyrics?.trim() ? request.lyrics : "[Instrumental]") : undefined,
      seed: hasSeed(task) ? seed : null,
      params: request.params,
      durationMs,
      outputs: result.outputs,
      input: request.input,
      favorite: false,
    };
    await useGalleryStore.getState().add(item);

    set((s) => ({
      resultsByTask: { ...s.resultsByTask, [task]: item },
      generating: null,
      abort: null,
      pipeline: { status: "ready", loaded: engine.loaded, loading: null, load: null, error: null },
    }));
    const noun = taskNoun(task);
    toast.success(`${noun} ready`, `${formatElapsed(durationMs / 1000)} on ${model.name}. Saved to your gallery.`);
    if (result.notice) toast.warning("Saved without MP4 playback", result.notice);
  } catch (error) {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    const aborted = Boolean(runController?.signal.aborted || loadController?.signal.aborted) || isAbortError(error);
    if (aborted) {
      if (phase === "loading") {
        await engine.dispose();
        set({ pipeline: EMPTY_PIPELINE });
        toast.info("Model loading cancelled", "Nothing was kept in GPU memory.");
      } else {
        const loaded = engine.loaded;
        set({
          pipeline: { status: loaded ? "ready" : "idle", loaded, loading: null, load: null, error: null },
        });
        toast.info("Generation cancelled", loaded ? "The model stays loaded — try again whenever you like." : "Nothing was saved.");
      }
    } else {
      console.error("Generation failed", error);
      const message = errorMessage(error);
      const deviceFailure = isDeviceFailure(message) || /vkallocatememory|gpuoutofmemory/i.test(message);
      if (phase === "loading") {
        await engine.dispose();
        set({ pipeline: { ...EMPTY_PIPELINE, error: message } });
        toast.error("Could not load the model", `${message}${errorHint(message)}`);
      } else if (deviceFailure) {
        // The GPU ran out of memory or lost its device: release it, and on the first failure switch the
        // task to the Low VRAM strategy (weights offloaded per stage) and retry once automatically.
        await engine.dispose();
        set({ pipeline: { ...EMPTY_PIPELINE, error: message } });
        if (attempt <= 1 && descriptor.placement !== "low") {
          set((s) => withLowPlacement(s, task) as Partial<StudioStore>);
          toast.warning(
            "GPU memory was tight — switching to Low VRAM",
            "The GPU ran out of memory and dropped its device. The studio released it, selected Low VRAM for this task and will retry once using per-stage offloading.",
          );
          const retrySeed = hasSeed(task) ? seed : undefined;
          window.setTimeout(() => {
            void executeGeneration(get, set, retrySeed, attempt + 1);
          }, 80);
          return;
        }
        toast.error("The GPU ran out of memory", `${message} The model was released. Pick a smaller GGUF quant or a smaller output in Model options, then generate again.`);
      } else {
        const loaded = engine.loaded;
        set({ pipeline: { status: loaded ? "ready" : "idle", loaded, loading: null, load: null, error: message } });
        toast.error("Generation failed", `${message}${errorHint(message)}`);
      }
    }
  } finally {
    const loaded = engine.loaded;
    set((s) => ({
      generating: null,
      abort: null,
      pipeline:
        s.pipeline.status === "loading" || s.pipeline.status === "generating"
          ? { status: loaded ? "ready" : "idle", loaded, loading: null, load: null, error: s.pipeline.error }
          : s.pipeline,
    }));
  }
}

async function executeLoadOnly(get: Get, set: Set): Promise<void> {
  const state = get();
  if (state.generating) return;
  const task = state.activeTask;
  const model = getModel(state.modelByTask[task]);
  const descriptor = descriptorForTask(state, task);
  const key = sessionKey(descriptor);
  if (engine.loaded?.sessionKey === key) {
    toast.info("Already loaded", `${model.name} is warm and ready.`);
    return;
  }
  const token = state.tokens[model.id]?.trim();
  if (model.gated && !token) {
    toast.warning("Token required", `${model.name} is gated — paste your Hugging Face read token in Model options first.`);
    return;
  }
  const controller = new AbortController();
  const startedAt = performance.now();
  const tracker = new LoadProgressTracker((snap) => {
    set((s) => ({ pipeline: { ...s.pipeline, load: snap } }));
  });
  set({
    pipeline: { status: "loading", loaded: null, loading: { modelId: model.id, descriptor }, load: tracker.snapshot(), error: null },
    abort: controller,
    generating: {
      task,
      modelId: model.id,
      phase: "loading",
      stage: "loading",
      stageLabel: "Preparing model",
      step: null,
      totalSteps: null,
      percent: null,
      startedAt,
      detail: null,
      notice: null,
      previewUrl: null,
      seed: 0,
    },
  });
  try {
    await engine.ensureLoaded(model, descriptor, {
      token,
      signal: controller.signal,
      onLoadEvent: (event) => tracker.event(event),
      onLoadNote: (message) => tracker.note(message),
    });
    if (controller.signal.aborted) {
      await engine.dispose();
      set({ pipeline: EMPTY_PIPELINE });
      return;
    }
    set({
      pipeline: { status: "ready", loaded: engine.loaded, loading: null, load: null, error: null },
      generating: null,
      abort: null,
    });
    toast.success(`${model.name} is loaded`, `Warm on the GPU after ${formatElapsed((performance.now() - startedAt) / 1000)}. Hit Generate when you are ready.`);
  } catch (error) {
    await engine.dispose();
    if (controller.signal.aborted || isAbortError(error)) {
      set({ pipeline: EMPTY_PIPELINE, generating: null, abort: null });
      toast.info("Model loading cancelled", "Nothing was kept in GPU memory.");
      return;
    }
    const message = errorMessage(error);
    set({ pipeline: { ...EMPTY_PIPELINE, error: message }, generating: null, abort: null });
    toast.error("Could not load the model", `${message}${errorHint(message)}`);
  }
}
