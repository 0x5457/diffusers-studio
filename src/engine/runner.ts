import type { ImageLike, LoadProgressEvent } from "@huggingface/diffusers";
import { computeWaveformPeaks } from "../lib/audio";
import { loadDiffusers } from "../lib/diffusers";
import { makeThumbnail } from "../lib/image";
import { defaultGguf, sessionKey, type LoadDescriptor, type ModelSpec } from "./catalog";
import type { MediaOutput } from "./types";

export interface GenProgress {
  stage: string;
  step?: number;
  total?: number;
  detail?: string;
}

export interface LoadHooks {
  /** Raw Diffusers.js load events (bytes, components, phases). */
  onLoadEvent?: (event: LoadProgressEvent) => void;
  /** A human-readable status line for steps outside the checkpoint stream (e.g. adapters). */
  onLoadNote?: (message: string) => void;
  signal?: AbortSignal;
}

export interface RunHooks {
  onProgress?: (progress: GenProgress) => void;
  /** Live latent preview (Qwen-Image) as a PNG/WebP blob. */
  onPreview?: (blob: Blob) => void;
  /** Non-fatal status message, e.g. live preview decoder loading. Null clears it. */
  onNotice?: (message: string | null) => void;
  signal?: AbortSignal;
}

export interface ImageJob {
  task: "image";
  prompt: string;
  width: number;
  height: number;
  steps: number;
  seed: number;
}

export interface EditJob {
  task: "edit";
  prompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  steps: number;
  guidance: number;
  loraScale: number;
  livePreview: boolean;
  seed: number;
  images: ImageLike[];
}

export interface UpscaleJob {
  task: "upscale";
  scale: number;
  creativity: number;
  overlap: number;
  image: ImageData;
}

export interface VideoJob {
  task: "video";
  prompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  frames: number;
  steps: number;
  guidance: number;
  cache: boolean;
  seed: number;
}

export interface MusicJob {
  task: "music";
  prompt: string;
  lyrics: string;
  duration: number;
  bpm?: number;
  keyscale?: string;
  timesignature: string;
  language: string;
  steps: number;
  shift: number;
  seed: number;
}

export type GenerationJob = ImageJob | EditJob | UpscaleJob | VideoJob | MusicJob;

export interface RunResult {
  outputs: MediaOutput[];
  notice?: string;
}

interface Session {
  key: string;
  modelId: string;
  spec: ModelSpec;
  descriptor: LoadDescriptor;
  // The library's pipelines are distinct callable classes; dispatch happens per model family.
  pipe: any;
  previewVae?: any;
  previewFailed?: boolean;
}

type RawImageLike = any;

const PREVIEW_VAE_REPO = "madebyollin/taeqi2_1";

class StudioEngine {
  #session: Session | null = null;
  #loading = false;

  get loaded(): { modelId: string; sessionKey: string; descriptor: LoadDescriptor } | null {
    if (!this.#session) return null;
    const { modelId, key, descriptor } = this.#session;
    return { modelId, sessionKey: key, descriptor };
  }

  get isSessionLoading(): boolean {
    return this.#loading;
  }

  /**
   * Load the pipeline for `spec` + `descriptor`, reusing the current session when its key matches.
   * Always disposes a previous pipeline first: only one large model stays on the GPU at a time.
   */
  async ensureLoaded(spec: ModelSpec, descriptor: LoadDescriptor, hooks: LoadHooks & { token?: string } = {}): Promise<void> {
    const key = sessionKey(descriptor);
    if (this.#session?.key === key) return;
    if (this.#loading) throw new Error("A model is already loading. Wait for it to finish or cancel first.");
    this.#loading = true;
    try {
      await this.dispose();
      hooks.signal?.throwIfAborted();
      const mod = await loadDiffusers();
      hooks.signal?.throwIfAborted();

      const ggufFile = descriptor.ggufFile ?? defaultGguf(spec);
      const availability = spec.modular
        ? await mod.ModularPipeline.checkAvailability(spec.id, ggufFile ? { gguf_file: ggufFile } : undefined)
        : await mod.DiffusionPipeline.checkAvailability(spec.id, ggufFile ? { gguf_file: ggufFile } : undefined);
      hooks.signal?.throwIfAborted();
      if (!availability.ok) throw new Error(availability.reason ?? "This device cannot run the selected model.");

      const progress_callback = (event: LoadProgressEvent) => hooks.onLoadEvent?.(event);
      const common: Record<string, any> = { progress_callback, signal: hooks.signal };
      const placement = descriptor.placement;
      if (placement !== "fast") common.device_map = "cpu";

      let pipe: any = null;
      const fromPretrained = (factory: unknown, id: string, options: Record<string, unknown>) =>
        (factory as (id: string, opts: Record<string, unknown>) => Promise<any>)(id, options);

      try {
        switch (spec.pipeline) {
          case "Flux2KleinPipeline":
          case "DreamLiteMobilePipeline":
          case "AceStepPipeline": {
            pipe = await fromPretrained(mod.DiffusionPipeline.from_pretrained, spec.id, common);
            break;
          }
          case "Ideogram46Pipeline": {
            const token = hooks.token?.trim();
            if (spec.gated && !token) {
              throw new Error("Ideogram 4.6 is gated. Accept its licence on Hugging Face, then paste a read token in Model options.");
            }
            pipe = await fromPretrained(mod.DiffusionPipeline.from_pretrained, spec.id, token ? { ...common, token } : common);
            if (spec.lora && descriptor.useLora) {
              hooks.onLoadNote?.(`Loading ${spec.lora.name.toLowerCase()}…`);
              await pipe.load_lora_weights(spec.lora.repo, {
                weight_name: spec.lora.weightName,
                adapter_name: spec.lora.adapterName,
              });
              hooks.signal?.throwIfAborted();
            }
            break;
          }
          case "QwenImage21Pipeline": {
            pipe = await fromPretrained(mod.DiffusionPipeline.from_pretrained, spec.id, {
              ...common,
              ...(ggufFile ? { gguf_file: ggufFile } : {}),
            });
            const lora = spec.lora;
            if (lora) {
              hooks.onLoadNote?.(`Loading ${lora.name}…`);
              await pipe.load_lora_weights(lora.repo, {
                ...(lora.weightName ? { weight_name: lora.weightName } : {}),
                adapter_name: lora.adapterName,
              });
              pipe.set_adapters(lora.adapterName, 1);
              if (lora.schedulerOverride) {
                pipe.scheduler = mod.FlowMatchEulerDiscreteScheduler.from_config(pipe.scheduler.config, {
                  use_dynamic_shifting: false,
                  shift: 1,
                  shift_terminal: null,
                });
              }
              hooks.signal?.throwIfAborted();
            }
            break;
          }
          case "Flux3DistilledModularPipeline": {
            pipe = await fromPretrained(mod.ModularPipeline.from_pretrained, spec.id, {
              ...common,
              ...(ggufFile ? { gguf_file: ggufFile } : {}),
            });
            break;
          }
          case "KandinskyImageSRModularPipeline": {
            pipe = await fromPretrained(mod.ModularPipeline.from_pretrained, spec.id, {
              ...common,
              ...(ggufFile ? { gguf_file: ggufFile } : {}),
              dtype: "bfloat16",
            });
            break;
          }
          case "WanPipeline": {
            pipe = await fromPretrained(mod.DiffusionPipeline.from_pretrained, spec.id, {
              ...common,
              dtype: descriptor.halfPrecision ? "float16" : "float32",
            });
            if (spec.lora && descriptor.useLora) {
              hooks.onLoadNote?.(`Loading ${spec.lora.name.toLowerCase()}…`);
              await pipe.load_lora_weights(spec.lora.repo, {
                ...(spec.lora.weightName ? { weight_name: spec.lora.weightName } : {}),
                adapter_name: spec.lora.adapterName,
              });
              hooks.signal?.throwIfAborted();
            }
            break;
          }
          default:
            throw new Error(`No loader is wired up for ${spec.pipeline}`);
        }

        if (placement !== "fast" && pipe) {
          if (placement === "balanced" && "text_encoder" in pipe) {
            pipe._exclude_from_cpu_offload = ["text_encoder"];
          }
          pipe.enable_model_cpu_offload();
        }
        hooks.signal?.throwIfAborted();
        this.#session = { key, modelId: spec.id, spec, descriptor, pipe };
      } catch (error) {
        if (pipe) {
          try {
            await pipe.dispose?.();
          } catch {
            // The original failure is the interesting one.
          }
        }
        throw error;
      }
    } finally {
      this.#loading = false;
    }
  }

  async dispose(): Promise<void> {
    const current = this.#session;
    this.#session = null;
    if (!current) return;
    try {
      await current.pipe?.dispose?.();
    } catch (error) {
      console.warn("Diffusers.js dispose() failed", error);
    }
  }

  async run(job: GenerationJob, hooks: RunHooks = {}): Promise<RunResult> {
    const session = this.#session;
    if (!session) throw new Error("No model is loaded yet.");
    const mod = await loadDiffusers();
    const progress_callback = (stage: string, step?: number, total?: number, detail?: { message: string }) =>
      hooks.onProgress?.({ stage, step, total, detail: detail?.message });
    const generator = new mod.Generator().manual_seed("seed" in job ? job.seed : 0);
    const pipe = session.pipe;

    switch (job.task) {
      case "image": {
        let raw: RawImageLike[];
        if (session.spec.pipeline === "Flux3DistilledModularPipeline") {
          const images = await pipe({
            prompt: job.prompt,
            width: job.width,
            height: job.height,
            num_inference_steps: job.steps,
            generator,
            progress_callback,
            signal: hooks.signal,
            output: "images",
          });
          raw = images as RawImageLike[];
        } else {
          const { images } = await pipe({
            prompt: job.prompt,
            width: job.width,
            height: job.height,
            num_inference_steps: job.steps,
            generator,
            progress_callback,
            signal: hooks.signal,
          });
          raw = images as RawImageLike[];
        }
        hooks.signal?.throwIfAborted();
        return { outputs: [await imageOutput(raw[0])] };
      }

      case "edit": {
        const options: Record<string, any> = {
          prompt: job.prompt,
          width: job.width,
          height: job.height,
          num_inference_steps: job.steps,
          generator,
          progress_callback,
          signal: hooks.signal,
        };
        if (job.guidance > 1) options.true_cfg_scale = job.guidance;
        if (job.guidance > 1 && job.negativePrompt.trim()) options.negative_prompt = job.negativePrompt.trim();
        if (job.images.length === 1) options.image = job.images[0];
        else if (job.images.length > 1) options.image = job.images;
        if (session.spec.lora?.scaleSlider) options.attention_kwargs = { scale: job.loraScale };

        if (job.livePreview && !session.previewFailed) {
          let previewVae = session.previewVae;
          if (!previewVae) {
            try {
              hooks.onNotice?.("Loading the tiny preview decoder (~306 MB)…");
              previewVae = await mod.AutoencoderTiny.from_pretrained(PREVIEW_VAE_REPO);
              session.previewVae = previewVae;
              hooks.onNotice?.(null);
            } catch (error) {
              session.previewFailed = true;
              console.warn("AutoencoderTiny preview unavailable", error);
              hooks.onNotice?.("Live preview is unavailable — continuing without it.");
              previewVae = null;
            }
          }
          if (previewVae) attachLivePreview(options, previewVae, job, hooks);
        }

        const { images } = await pipe(options);
        hooks.signal?.throwIfAborted();
        return { outputs: [await imageOutput((images as RawImageLike[])[0])] };
      }

      case "upscale": {
        const result = await pipe({
          image: job.image,
          upscale_factor: job.scale,
          creativity: job.creativity,
          overlap: job.overlap,
          progress_callback,
          signal: hooks.signal,
        });
        hooks.signal?.throwIfAborted();
        const raw: RawImageLike = Array.isArray(result) ? result[0] : result?.images?.[0];
        if (!raw) throw new Error("The upscaler returned no image.");
        return { outputs: [await imageOutput(raw)] };
      }

      case "video": {
        const transformer = pipe.transformer;
        const cacheEnabled = Boolean(transformer?.is_cache_enabled);
        if (transformer) {
          if (job.cache && !cacheEnabled) transformer.enable_cache(new mod.FirstBlockCacheConfig({ threshold: 0.05 }));
          else if (!job.cache && cacheEnabled) transformer.disable_cache();
        }
        const useLora = Boolean(session.spec.lora && session.descriptor.useLora);
        const options: Record<string, any> = {
          prompt: job.prompt,
          width: job.width,
          height: job.height,
          num_frames: job.frames,
          num_inference_steps: job.steps,
          guidance_scale: useLora ? 1 : job.guidance,
          generator,
          progress_callback,
          signal: hooks.signal,
        };
        if (!useLora && job.guidance > 1 && job.negativePrompt.trim()) options.negative_prompt = job.negativePrompt.trim();
        const { frames } = await pipe(options);
        hooks.signal?.throwIfAborted();
        const videoFrames: RawImageLike[] = frames[0];
        if (!videoFrames?.length) throw new Error("The video pipeline returned no frames.");
        const fps = 16;
        const poster = await videoFrames[0].toBlob();
        const filmstripCount = Math.min(5, videoFrames.length);
        const filmstrip: Blob[] = [];
        for (let i = 0; i < filmstripCount; i += 1) {
          const index = Math.round((i * (videoFrames.length - 1)) / Math.max(1, filmstripCount - 1));
          const frameBlob = await videoFrames[index]!.toBlob();
          filmstrip.push(await makeThumbnail(frameBlob, 360, 0.8));
        }
        let blob: Blob | null = null;
        let notice: string | undefined;
        try {
          blob = await mod.export_to_video(videoFrames, undefined, fps);
        } catch (error) {
          console.warn("MP4 export failed", error);
          notice =
            "MP4 encoding is unavailable in this browser (WebCodecs H.264). The poster frames are saved instead — try desktop Chrome or Edge for video playback.";
        }
        return {
          notice,
          outputs: [
            {
              kind: "video",
              blob,
              poster,
              filmstrip,
              width: videoFrames[0].width,
              height: videoFrames[0].height,
              fps,
              frames: videoFrames.length,
            },
          ],
        };
      }

      case "music": {
        const options: Record<string, any> = {
          prompt: job.prompt,
          lyrics: job.lyrics.trim() || "[Instrumental]",
          audio_duration: job.duration,
          vocal_language: job.language,
          num_inference_steps: job.steps,
          shift: job.shift,
          generator,
          progress_callback,
          signal: hooks.signal,
        };
        if (job.bpm && job.bpm > 0) options.bpm = job.bpm;
        if (job.keyscale) options.keyscale = job.keyscale;
        if (job.timesignature) options.timesignature = job.timesignature;
        const { audios } = await pipe(options);
        hooks.signal?.throwIfAborted();
        const audio = audios[0];
        if (!audio) throw new Error("The music pipeline returned no audio.");
        const blob: Blob = audio.toBlob();
        const channels = Math.max(1, audio.channels ?? 1);
        const frames = audio.audio.length / channels;
        return {
          outputs: [
            {
              kind: "audio",
              blob,
              peaks: computeWaveformPeaks(audio.audio, channels, 180),
              duration: frames / audio.sampling_rate,
              sampleRate: audio.sampling_rate,
              channels,
            },
          ],
        };
      }

      default:
        throw new Error(`Unsupported task: ${(job as { task: string }).task}`);
    }
  }
}

/**
 * Decode TAE previews directly inside the step callback. Intermediate latents are extrapolated
 * along the flow-matching trajectory to a clean-image estimate so the preview sharpens as it goes.
 */
function attachLivePreview(
  options: Record<string, any>,
  previewVae: any,
  job: EditJob,
  hooks: RunHooks,
): void {
  options.callback_on_step_end_tensor_inputs = ["latents"];
  let previous: Float32Array | null = null;
  let lastPreviewAt = 0;
  let errors = 0;
  options.callback_on_step_end = async (
    p: any,
    step: number,
    _timestep: number,
    callbackKwargs: { latents?: Float32Array },
  ) => {
    if (errors >= 2) return;
    try {
      const latents = callbackKwargs.latents;
      if (!(latents instanceof Float32Array)) return;
      const sigmas: Float32Array | null = p.scheduler?.sigmas ?? null;
      const currentSigma = sigmas && sigmas.length > step ? (sigmas[step] ?? 0) : 0;
      const nextSigma = sigmas && sigmas.length > step + 1 ? (sigmas[step + 1] ?? 0) : 0;
      const lastStep = step + 1 >= job.steps || nextSigma === 0;
      const now = performance.now();
      if (!lastStep && !previous) {
        previous = latents;
        return;
      }
      if (!lastStep && now - lastPreviewAt < 220) {
        previous = latents;
        return;
      }
      let estimate: Float32Array = latents;
      const denom = nextSigma - currentSigma;
      if (!lastStep && previous && Number.isFinite(denom) && Math.abs(denom) > 1e-7) {
        estimate = new Float32Array(latents.length);
        const factor = nextSigma / denom;
        for (let i = 0; i < latents.length; i += 1) {
          const value = latents[i] ?? 0;
          estimate[i] = value - factor * (value - (previous[i] ?? 0));
        }
      }
      previous = latents;
      lastPreviewAt = now;
      const image = await p.decode_latents(estimate, {
        height: job.height,
        width: job.width,
        vae: previewVae,
      });
      const blob = await image.toBlob();
      hooks.onPreview?.(blob);
    } catch (error) {
      errors += 1;
      if (errors === 1) console.warn("Live preview step failed", error);
    }
  };
}

async function imageOutput(raw: RawImageLike): Promise<MediaOutput> {
  if (!raw) throw new Error("The pipeline returned no image.");
  const blob: Blob = await raw.toBlob();
  const thumb = await makeThumbnail(blob);
  return { kind: "image", blob, thumb, width: raw.width, height: raw.height };
}

export const engine = new StudioEngine();
