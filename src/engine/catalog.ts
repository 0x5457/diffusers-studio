import type { Placement, TaskId } from "./types";

export interface TaskTheme {
  from: string;
  to: string;
  /** "r, g, b" for translucent glows. */
  rgb: string;
  /** Foreground colour that reads well on the accent gradient. */
  fg: string;
}

export interface TaskMeta {
  id: TaskId;
  label: string;
  navHint: string;
  title: string;
  headline: string;
  sub: string;
  action: string;
  resultNoun: string;
  theme: TaskTheme;
}

export const TASK_ORDER: TaskId[] = ["image", "edit", "upscale", "video", "music"];

export const TASKS: Record<TaskId, TaskMeta> = {
  image: {
    id: "image",
    label: "Image",
    navHint: "Text to image",
    title: "Text to image",
    headline: "Imagine anything",
    sub: "Describe a scene, a mood, a material. A distilled diffusion model paints it on your GPU — four steps, no server.",
    action: "Generate image",
    resultNoun: "image",
    theme: { from: "#8b5cf6", to: "#ec4899", rgb: "139, 92, 246", fg: "#ffffff" },
  },
  edit: {
    id: "edit",
    label: "Edit",
    navHint: "Create & edit",
    title: "Create & edit",
    headline: "Rewrite a picture",
    sub: "Generate from text, or drop in reference pictures and call them “Picture 1”, “Picture 2” in your prompt.",
    action: "Run Qwen-Image",
    resultNoun: "image",
    theme: { from: "#38bdf8", to: "#6366f1", rgb: "56, 189, 248", fg: "#ffffff" },
  },
  upscale: {
    id: "upscale",
    label: "Upscale",
    navHint: "Super resolution",
    title: "Super resolution",
    headline: "More pixels, more detail",
    sub: "Kandinsky ImageSR cleans up an image at 1×, doubles it at 2× or quadruples it at 4× in one step per tile.",
    action: "Upscale image",
    resultNoun: "upscaled image",
    theme: { from: "#34d399", to: "#84cc16", rgb: "52, 211, 153", fg: "#05140d" },
  },
  video: {
    id: "video",
    label: "Video",
    navHint: "Text to video",
    title: "Text to video",
    headline: "Give a moment five seconds",
    sub: "Describe the subject, the motion and the camera. Wan renders 16 fps clips that play back as H.264 MP4.",
    action: "Generate video",
    resultNoun: "video",
    theme: { from: "#fbbf24", to: "#f97316", rgb: "251, 191, 36", fg: "#1a0e03" },
  },
  music: {
    id: "music",
    label: "Music",
    navHint: "Text to music",
    title: "Text to music",
    headline: "Write a song in words",
    sub: "Set the style, write structured lyrics and ACE-Step performs 48 kHz stereo with vocals and instruments.",
    action: "Compose music",
    resultNoun: "track",
    theme: { from: "#fb7185", to: "#d946ef", rgb: "251, 113, 133", fg: "#ffffff" },
  },
};

export interface StepsSpec {
  default: number;
  min: number;
  max: number;
  hint: string;
}

export interface GuidanceSpec {
  label: string;
  default: number;
  min: number;
  max: number;
  step: number;
  hint: string;
}

export interface QuantOption {
  file: string;
  label: string;
  /** Approximate total download including shared components. */
  sizeGb: number;
  note?: string;
}

export interface LoraSpec {
  repo: string;
  weightName?: string;
  adapterName: string;
  name: string;
  note: string;
  license: string;
  commercial: "yes" | "no" | "check";
  /** Steps to use while the adapter is active. */
  steps: number;
  /** Fixed guidance while active (Wan CausVid runs without guidance). */
  guidance?: number;
  /** DMD2 models use a shift-1, non-dynamic flow-matching schedule. */
  schedulerOverride?: boolean;
  scaleSlider?: boolean;
  defaultOn: boolean;
  /** "toggle": optional accelerator. "always": the checkpoint's identity. */
  mode: "toggle" | "always";
}

export interface VideoSizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
  tag?: string;
}

export interface FramePreset {
  frames: number;
  label: string;
  seconds: string;
}

export interface ModelSpec {
  id: string;
  name: string;
  family: string;
  variant: string;
  task: TaskId;
  pipeline: string;
  modular: boolean;
  blurb: string;
  details?: string;
  sizeGb: number;
  sizeLabel: string;
  license: string;
  commercial: "yes" | "no" | "check";
  licenseNote?: string;
  gated?: boolean;
  recommended?: boolean;
  badge?: string;
  steps: StepsSpec;
  guidance?: GuidanceSpec;
  negativePrompt: boolean;
  /** Text-to-image resolution controls. */
  dimensions: {
    default: number;
    options: number[];
    multiple: number;
    min: number;
    max: number;
    maxArea?: number;
  };
  gguf?: QuantOption[];
  lora?: LoraSpec;
  defaultPlacement: Placement;
  supportsHalf?: boolean;
  livePreview?: boolean;
  acceptsPictures?: "optional" | "required";
  /** Image editing supports an aspect that follows the last reference picture. */
  matchInputAspect?: boolean;
  video?: {
    sizes: VideoSizePreset[];
    frames: FramePreset[];
    defaultFrames: number;
    fps: number;
  };
}

const QWEN_QUANTS: QuantOption[] = [
  { file: "qwen-image-2.1-turbo-Q4_K_M.gguf", label: "Q4_K_M", sizeGb: 9.3, note: "Default · balanced quality and size" },
  { file: "qwen-image-2.1-turbo-Q2_K.gguf", label: "Q2_K", sizeGb: 7.6, note: "Smallest" },
  { file: "qwen-image-2.1-turbo-Q3_K_S.gguf", label: "Q3_K_S", sizeGb: 7.8 },
  { file: "qwen-image-2.1-turbo-Q3_K_M.gguf", label: "Q3_K_M", sizeGb: 8.3 },
  { file: "qwen-image-2.1-turbo-Q3_K_XL.gguf", label: "Q3_K_XL", sizeGb: 8.7 },
  { file: "qwen-image-2.1-turbo-Q4_K_S.gguf", label: "Q4_K_S", sizeGb: 9.0 },
  { file: "qwen-image-2.1-turbo-Q5_K_S.gguf", label: "Q5_K_S", sizeGb: 9.6 },
  { file: "qwen-image-2.1-turbo-Q5_K_M.gguf", label: "Q5_K_M", sizeGb: 10.5 },
  { file: "qwen-image-2.1-turbo-Q6_K.gguf", label: "Q6_K", sizeGb: 11.4 },
  { file: "qwen-image-2.1-turbo-Q6_K_XL.gguf", label: "Q6_K_XL", sizeGb: 11.8 },
  { file: "qwen-image-2.1-turbo-Q8_0.gguf", label: "Q8_0", sizeGb: 12.7, note: "Largest" },
];

const QWEN_BASE_QUANTS: QuantOption[] = QWEN_QUANTS.map((q) => ({
  ...q,
  file: q.file.replace("qwen-image-2.1-turbo-", "qwen-image-2.1-"),
  sizeGb: Number((q.sizeGb + 0.7).toFixed(1)),
  note: q.label === "Q4_K_M" ? "Default · paired with the DMD2 LoRA" : q.note,
}));

const FLUX3_QUANTS: QuantOption[] = [
  { file: "flux-3-image-klein-UD-Q4_K_XL.gguf", label: "UD-Q4_K_XL", sizeGb: 13.1, note: "Default · Unsloth dynamic quant" },
  { file: "flux-3-image-klein-UD-Q2_K_XL.gguf", label: "UD-Q2_K_XL", sizeGb: 11.8, note: "Smallest" },
  { file: "flux-3-image-klein-Q3_K_M.gguf", label: "Q3_K_M", sizeGb: 12.2 },
  { file: "flux-3-image-klein-UD-Q3_K_XL.gguf", label: "UD-Q3_K_XL", sizeGb: 12.5 },
  { file: "flux-3-image-klein-Q4_K_M.gguf", label: "Q4_K_M", sizeGb: 12.9 },
  { file: "flux-3-image-klein-Q5_K_M.gguf", label: "Q5_K_M", sizeGb: 13.4 },
  { file: "flux-3-image-klein-UD-Q5_K_XL.gguf", label: "UD-Q5_K_XL", sizeGb: 13.7 },
  { file: "flux-3-image-klein-Q6_K.gguf", label: "Q6_K", sizeGb: 14.0 },
  { file: "flux-3-image-klein-Q8_0.gguf", label: "Q8_0", sizeGb: 15.3 },
  { file: "flux-3-image-klein-BF16.gguf", label: "BF16", sizeGb: 20.3, note: "Largest · full precision" },
];

const KANDINSKY_QUANTS: QuantOption[] = [
  { file: "Kandinsky-ImageSR-2.0-x1-Q8_0.gguf", label: "Q8_0", sizeGb: 4.4, note: "One-step transformer · 8-bit" },
];

const BONSAI_STEPS: StepsSpec = { default: 4, min: 1, max: 50, hint: "Distilled for 4 steps — extra steps rarely help." };
const BONSAI_DIMS: ModelSpec["dimensions"] = { default: 1024, options: [512, 768, 1024, 1280, 1536], multiple: 16, min: 256, max: 2048 };

export const MODELS: ModelSpec[] = [
  {
    id: "prism-ml/bonsai-image-ternary-4B-mlx-2bit",
    name: "Bonsai Image 4B",
    family: "Bonsai Image",
    variant: "Ternary · 2-bit",
    task: "image",
    pipeline: "Flux2KleinPipeline",
    modular: false,
    recommended: true,
    badge: "Best first run",
    blurb:
      "FLUX.2 Klein distilled into a compact ternary checkpoint. Four steps to a crisp 1024 px image — the lightest full-quality download in the studio.",
    details: "Weights stream directly to the GPU while loading. On 8 GB cards, pick Low VRAM for repeat runs — or let the studio switch automatically if a run exhausts GPU memory. A 1-bit Binary variant is available if you are short on space.",
    sizeGb: 3.9,
    sizeLabel: "3.9 GB",
    license: "Apache 2.0",
    commercial: "yes",
    steps: BONSAI_STEPS,
    negativePrompt: false,
    dimensions: BONSAI_DIMS,
    defaultPlacement: "fast",
  },
  {
    id: "prism-ml/bonsai-image-binary-4B-mlx-1bit",
    name: "Bonsai Image 4B",
    family: "Bonsai Image",
    variant: "Binary · 1-bit",
    task: "image",
    pipeline: "Flux2KleinPipeline",
    modular: false,
    blurb:
      "The 1-bit sibling of Bonsai. Slightly smaller and a touch rougher in fine textures, for GPUs or disks with less headroom.",
    sizeGb: 3.4,
    sizeLabel: "3.4 GB",
    license: "Apache 2.0",
    commercial: "yes",
    steps: BONSAI_STEPS,
    negativePrompt: false,
    dimensions: BONSAI_DIMS,
    defaultPlacement: "fast",
  },
  {
    id: "carlofkl/DreamLite-mobile",
    name: "DreamLite Mobile",
    family: "DreamLite",
    variant: "4-step · tiny 8× VAE",
    task: "image",
    pipeline: "DreamLiteMobilePipeline",
    modular: false,
    blurb:
      "A compact, phone-class diffusion model built around an ultra-light autoencoder. Quick, playful and happy on modest GPUs.",
    sizeGb: 3.6,
    sizeLabel: "3.6 GB",
    license: "CC BY-NC 4.0",
    commercial: "no",
    licenseNote: "DreamLite is licensed for non-commercial use only.",
    steps: { default: 4, min: 1, max: 8, hint: "Distilled for 4 steps (1–8 works well)." },
    negativePrompt: false,
    dimensions: { default: 1024, options: [512, 768, 1024, 1280], multiple: 8, min: 256, max: 2048 },
    defaultPlacement: "fast",
  },
  {
    id: "unsloth/flux-3-image-klein-GGUF",
    name: "FLUX.3 Klein",
    family: "FLUX.3 Klein",
    variant: "GGUF · 16-step distilled",
    task: "image",
    pipeline: "Flux3DistilledModularPipeline",
    modular: true,
    blurb:
      "A 4-to-16 step distilled model with outstanding prompt following, composition and typography. Ships as GGUF and scales from a ~12 GB draft quant to full BF16.",
    details: "The text encoder comes from the base snapshot. Choose a smaller denoiser quant in Model options if you are tight on disk.",
    sizeGb: 13.1,
    sizeLabel: "13.1 GB",
    license: "FLUX Kommunity license",
    commercial: "check",
    licenseNote: "Review the FLUX.3 Klein license on Hugging Face before commercial use.",
    steps: { default: 16, min: 4, max: 16, hint: "Trained for 4–16 steps; 16 gives the finest detail." },
    negativePrompt: false,
    dimensions: { default: 1024, options: [512, 768, 1024, 1280, 1536], multiple: 16, min: 256, max: 2048 },
    gguf: FLUX3_QUANTS,
    defaultPlacement: "low",
  },
  {
    id: "ideogram-ai/Ideogram-4.6-dev-nf4",
    name: "Ideogram 4.6",
    family: "Ideogram 4.6",
    variant: "NF4 · gated",
    task: "image",
    pipeline: "Ideogram46Pipeline",
    modular: false,
    gated: true,
    blurb:
      "A design and typography specialist: posters, signs, packaging and text-heavy layouts come out remarkably clean. Gated — bring your own Hugging Face read token.",
    details: "Accept the model licence on its Hugging Face page first, then paste a read token in Model options. Tokens stay in memory for this tab only.",
    sizeGb: 9.7,
    sizeLabel: "9.7 GB",
    license: "Non-commercial",
    commercial: "no",
    licenseNote: "Ideogram 4.6 is gated, non-commercial, and needs a Hugging Face token with access.",
    steps: { default: 12, min: 1, max: 12, hint: "12 steps at full quality, or 2 steps with the DMD2 LoRA." },
    negativePrompt: false,
    dimensions: { default: 2048, options: [1024, 1280, 1536, 2048], multiple: 16, min: 256, max: 8192, maxArea: 4096 * 4096 },
    lora: {
      repo: "linoyts/Ideogram-4.6-dev-DMD2-2steps",
      weightName: "pytorch_lora_weights.safetensors",
      adapterName: "dmd2",
      name: "DMD2 2-step LoRA",
      note: "Cuts sampling from 12 steps to 2. Adds a ~0.6 GB download.",
      license: "Non-commercial",
      commercial: "no",
      steps: 2,
      defaultOn: true,
      mode: "toggle",
    },
    defaultPlacement: "low",
  },
  {
    id: "unsloth/Qwen-Image-2.1-Turbo-GGUF",
    name: "Qwen-Image 2.1 Turbo",
    family: "Qwen-Image 2.1",
    variant: "GGUF · 8-step",
    task: "edit",
    pipeline: "QwenImage21Pipeline",
    modular: false,
    recommended: true,
    badge: "Generates & edits",
    blurb:
      "One model for text-to-image and instruction editing. Drop in reference pictures and call them “Picture 1”, “Picture 2” in the prompt. Turbo needs only 8 steps.",
    details: "With no reference pictures this is a fast text-to-image model. Adding pictures switches it into editing mode.",
    sizeGb: 9.3,
    sizeLabel: "9.3 GB",
    license: "Qwen research license",
    commercial: "check",
    licenseNote: "Qwen-Image 2.1 is released under the Qwen research license — check the terms before commercial use.",
    steps: { default: 8, min: 1, max: 50, hint: "Turbo is distilled for 8 steps; extra steps add little." },
    guidance: {
      label: "True CFG",
      default: 1,
      min: 1,
      max: 6,
      step: 0.5,
      hint: "At 1 guidance is skipped (fastest). Above 1 runs a second pass every step and unlocks the negative prompt.",
    },
    negativePrompt: true,
    dimensions: { default: 1024, options: [768, 1024, 1280, 1536], multiple: 32, min: 512, max: 2048 },
    gguf: QWEN_QUANTS,
    defaultPlacement: "low",
    livePreview: true,
    acceptsPictures: "optional",
    matchInputAspect: true,
  },
  {
    id: "unsloth/Qwen-Image-2.1-GGUF",
    name: "Qwen-Image 2.1 + DMD2",
    family: "Qwen-Image 2.1",
    variant: "GGUF · DMD2 Lightning 2-step",
    task: "edit",
    pipeline: "QwenImage21Pipeline",
    modular: false,
    blurb:
      "The full Qwen-Image 2.1 base model accelerated by the DMD2 Lightning v1.5 LoRA: two steps per image. Shares its text encoder and VAE with Turbo, so weights are reused.",
    details: "LoRA strength is adjustable from 0 to 1.5. Switching between this and Turbo reuses the cached text encoder and VAE.",
    sizeGb: 10.0,
    sizeLabel: "≈ 10.0 GB",
    license: "Qwen research license",
    commercial: "check",
    licenseNote: "Qwen-Image 2.1 is released under the Qwen research license — check the terms before commercial use.",
    steps: { default: 2, min: 1, max: 4, hint: "DMD2 Lightning is trained for 2 steps." },
    guidance: {
      label: "True CFG",
      default: 1,
      min: 1,
      max: 6,
      step: 0.5,
      hint: "At 1 guidance is skipped (fastest). Above 1 runs a second pass every step and unlocks the negative prompt.",
    },
    negativePrompt: true,
    dimensions: { default: 1024, options: [768, 1024, 1280, 1536], multiple: 32, min: 512, max: 2048 },
    gguf: QWEN_BASE_QUANTS,
    lora: {
      repo: "linoyts/Qwen-Image-2.1-DMD2-2steps",
      weightName: "pytorch_lora_weights_v1_5.safetensors",
      adapterName: "dmd2",
      name: "DMD2 Lightning v1.5",
      note: "Two-step acceleration adapter (~0.7 GB). Strength can be tuned per call.",
      license: "See adapter repository",
      commercial: "check",
      steps: 2,
      schedulerOverride: true,
      scaleSlider: true,
      defaultOn: true,
      mode: "always",
    },
    defaultPlacement: "low",
    livePreview: true,
    acceptsPictures: "optional",
    matchInputAspect: true,
  },
  {
    id: "kandinskylab/Kandinsky-ImageSR-2.0-GGUF",
    name: "Kandinsky ImageSR 2.0",
    family: "Kandinsky ImageSR",
    variant: "GGUF · Q8_0 · one-step",
    task: "upscale",
    pipeline: "KandinskyImageSRModularPipeline",
    modular: true,
    recommended: true,
    blurb:
      "A text-free super-resolution transformer. Enhancing runs one flow step per tile in overlapping passes: 1× for cleanup, 2× for doubling, 4× for quadrupling.",
    details: "Runs in bfloat16 with CPU-resident weights and offloading enabled by default, since peak memory is dominated by the output tiles.",
    sizeGb: 4.4,
    sizeLabel: "4.4 GB",
    license: "MIT",
    commercial: "yes",
    steps: { default: 1, min: 1, max: 1, hint: "One step per tile." },
    negativePrompt: false,
    dimensions: { default: 1024, options: [1024], multiple: 1, min: 1, max: 8192 },
    gguf: KANDINSKY_QUANTS,
    defaultPlacement: "low",
    acceptsPictures: "required",
  },
  {
    id: "Wan-AI/Wan2.1-T2V-1.3B-Diffusers",
    name: "Wan 2.1 T2V 1.3B",
    family: "Wan 2.1",
    variant: "FP16 denoiser · GGUF text encoder",
    task: "video",
    pipeline: "WanPipeline",
    modular: false,
    recommended: true,
    blurb:
      "A 1.3B text-to-video diffusion transformer. Describe the subject, how it moves and what the camera does; Wan renders 16 fps clips at 480p or smaller.",
    details: "The ~6.7 GB download covers the FP16 denoiser, VAE and a Q5_K_M GGUF UMT5 text encoder. Start small — 33 frames at a draft size — to preview results quickly.",
    sizeGb: 6.7,
    sizeLabel: "6.7 GB",
    license: "Apache 2.0 + CC BY-NC 4.0 LoRA",
    commercial: "check",
    licenseNote: "Wan 2.1 itself is Apache 2.0. The optional CausVid 4-step LoRA is non-commercial (CC BY-NC 4.0) — disable it for commercial work.",
    steps: { default: 30, min: 1, max: 50, hint: "Without a LoRA, use about 30 steps and guidance 5. With CausVid: 4 steps and no guidance." },
    guidance: {
      label: "Guidance",
      default: 5,
      min: 1,
      max: 10,
      step: 0.5,
      hint: "Without a LoRA, 5 is the Wan default. Ignored while the CausVid LoRA is active — it runs guidance-free at 1.",
    },
    negativePrompt: true,
    dimensions: { default: 480, options: [480], multiple: 16, min: 256, max: 832 },
    lora: {
      repo: "Kijai/WanVideo_comfy",
      weightName: "Wan21_CausVid_bidirect2_T2V_1_3B_lora_rank32.safetensors",
      adapterName: "causvid",
      name: "CausVid 4-step LoRA",
      note: "A video in 4 steps without guidance instead of ~30 steps with guidance. Adds a ~0.9 GB download.",
      license: "CC BY-NC 4.0 (non-commercial)",
      commercial: "no",
      steps: 4,
      guidance: 1,
      defaultOn: true,
      mode: "toggle",
    },
    defaultPlacement: "low",
    supportsHalf: true,
    video: {
      sizes: [
        { id: "832x480", label: "832 × 480", width: 832, height: 480, tag: "Trained size" },
        { id: "480x832", label: "480 × 832", width: 480, height: 832, tag: "Portrait" },
        { id: "624x352", label: "624 × 352", width: 624, height: 352 },
        { id: "352x624", label: "352 × 624", width: 352, height: 624 },
        { id: "416x256", label: "416 × 256", width: 416, height: 256, tag: "Fast draft" },
        { id: "256x416", label: "256 × 416", width: 256, height: 416, tag: "Fast portrait" },
      ],
      frames: [
        { frames: 17, label: "1 s", seconds: "17 frames" },
        { frames: 33, label: "2 s", seconds: "33 frames" },
        { frames: 49, label: "3 s", seconds: "49 frames" },
        { frames: 65, label: "4 s", seconds: "65 frames" },
        { frames: 81, label: "5 s", seconds: "81 frames" },
      ],
      defaultFrames: 81,
      fps: 16,
    },
  },
  {
    id: "ACE-Music/acestep-v15-xl-turbo-diffusers",
    name: "ACE-Step 1.5 XL Turbo",
    family: "ACE-Step 1.5",
    variant: "48 kHz stereo · 8-step",
    task: "music",
    pipeline: "AceStepPipeline",
    modular: false,
    recommended: true,
    blurb:
      "A complete song generator: a style prompt plus structured lyrics become a 48 kHz stereo track with vocals and instruments. Turbo needs only 8 steps.",
    details: "Use section tags like [Verse] and [Chorus] to shape the song. Leave lyrics empty for an instrumental.",
    sizeGb: 10.8,
    sizeLabel: "10.8 GB",
    license: "MIT",
    commercial: "yes",
    steps: { default: 8, min: 1, max: 20, hint: "Turbo is distilled for 8 steps." },
    negativePrompt: false,
    dimensions: { default: 1024, options: [1024], multiple: 1, min: 1, max: 8192 },
    defaultPlacement: "low",
  },
];

const MODEL_INDEX = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelSpec {
  const model = MODEL_INDEX.get(id);
  if (!model) throw new Error(`Unknown model: ${id}`);
  return model;
}

export function findModel(id: string): ModelSpec | undefined {
  return MODEL_INDEX.get(id);
}

export function modelsForTask(task: TaskId): ModelSpec[] {
  return MODELS.filter((m) => m.task === task);
}

export function defaultModelForTask(task: TaskId): ModelSpec {
  const list = modelsForTask(task);
  return list.find((m) => m.recommended) ?? list[0]!;
}

export function defaultGguf(model: ModelSpec): string | undefined {
  return model.gguf?.[0]?.file;
}

export function resolveSizeGb(model: ModelSpec, ggufFile?: string): number {
  if (ggufFile && model.gguf) {
    const found = model.gguf.find((q) => q.file === ggufFile);
    if (found) return found.sizeGb;
  }
  return model.sizeGb;
}


export function quantLabel(file: string): string {
  const match = /((?:UD-)?(?:I?Q\d\w*|BF16|F16|F32))\.gguf$/i.exec(file);
  return match?.[1] ?? file.replace(/\.gguf$/i, "");
}

/** Steps range for the model, adjusted when an optional LoRA changes the recipe. */
export function effectiveSteps(model: ModelSpec, useLora: boolean): { value: { default: number; min: number; max: number }; hint: string } {
  if (model.lora && useLora) {
    if (model.lora.mode === "toggle") {
      return {
        value: { default: model.lora.steps, min: 1, max: Math.max(4, model.lora.steps * 2) },
        hint: model.lora.note,
      };
    }
  }
  return { value: { default: model.steps.default, min: model.steps.min, max: model.steps.max }, hint: model.steps.hint };
}

/** Guidance slider config; null when the current recipe runs without guidance. */
export function effectiveGuidance(
  model: ModelSpec,
  useLora: boolean,
): { value: GuidanceSpec; fixed?: number; disabled?: boolean; note?: string } | null {
  if (model.lora && useLora && model.lora.guidance !== undefined) {
    return { value: model.guidance!, fixed: model.lora.guidance, disabled: true, note: model.guidance?.hint ?? "" };
  }
  if (!model.guidance) return null;
  if (model.id.startsWith("ideogram")) return { value: model.guidance, disabled: true, note: "This release supports guidance scale 1 (one pass per step)." };
  return { value: model.guidance };
}

export function commercialLabel(model: Pick<ModelSpec, "commercial">): { label: string; tone: "good" | "warn" | "bad" } {
  if (model.commercial === "yes") return { label: "Commercial use OK", tone: "good" };
  if (model.commercial === "no") return { label: "Non-commercial", tone: "bad" };
  return { label: "Check licence", tone: "warn" };
}

export interface LoadDescriptor {
  modelId: string;
  placement: Placement;
  ggufFile?: string;
  halfPrecision?: boolean;
  useLora?: boolean;
}

export function sessionKey(descriptor: LoadDescriptor): string {
  return [
    descriptor.modelId,
    descriptor.placement,
    descriptor.ggufFile ?? "-",
    descriptor.halfPrecision ? "fp16" : "fp32",
    descriptor.useLora ? "lora" : "-",
  ].join("|");
}

export function placementLabel(placement: Placement): string {
  if (placement === "fast") return "Fast · keep on GPU";
  if (placement === "balanced") return "Balanced · offload, keep encoder";
  return "Low VRAM · offload everything";
}

export function placementHint(placement: Placement): string {
  if (placement === "fast") {
    return "Weights stream straight to WebGPU and stay resident. Fastest repeat runs when the whole model fits in VRAM.";
  }
  if (placement === "balanced") {
    return "Weights are prepared locally in the browser, then uploaded per stage. The prompt encoder stays on the GPU.";
  }
  return "Weights are prepared locally, then each stage is uploaded, run and released. Lowest peak VRAM, best for 8 GB cards and big checkpoints.";
}
