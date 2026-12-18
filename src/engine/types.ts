export type TaskId = "image" | "edit" | "upscale" | "video" | "music";

export const TASK_IDS: readonly TaskId[] = ["image", "edit", "upscale", "video", "music"];

export function isTaskId(value: unknown): value is TaskId {
  return typeof value === "string" && (TASK_IDS as readonly string[]).includes(value);
}

/** Where the weights live while the pipeline runs. Mirrors Diffusers.js' device_map + offload policy. */
export type Placement = "fast" | "balanced" | "low";

export interface MediaImageOutput {
  kind: "image";
  blob: Blob;
  thumb?: Blob;
  width: number;
  height: number;
}

export interface MediaVideoOutput {
  kind: "video";
  /** H.264 MP4 from Diffusers.js' export_to_video. Null when the browser cannot encode MP4. */
  blob: Blob | null;
  poster: Blob;
  filmstrip: Blob[];
  width: number;
  height: number;
  fps: number;
  frames: number;
}

export interface MediaAudioOutput {
  kind: "audio";
  /** WAV blob from RawAudio.toBlob(). */
  blob: Blob;
  peaks: number[];
  duration: number;
  sampleRate: number;
  channels: number;
}

export type MediaOutput = MediaImageOutput | MediaVideoOutput | MediaAudioOutput;

export interface StoredInputImage {
  blob: Blob;
  width: number;
  height: number;
}

export interface GalleryItem {
  id: string;
  createdAt: number;
  task: TaskId;
  modelId: string;
  modelName: string;
  modelRepo: string;
  pipeline: string;
  prompt?: string;
  negativePrompt?: string;
  lyrics?: string;
  seed?: number | null;
  /** Plain JSON describing how the result was made. */
  params: Record<string, unknown>;
  durationMs: number;
  outputs: MediaOutput[];
  input?: StoredInputImage | null;
  favorite?: boolean;
}

/** The result currently shown on the studio stage (always mirrors a gallery item). */
export type GenerationRecord = GalleryItem;

export interface AvailabilityState {
  status: "checking" | "ok" | "unavailable" | "error";
  reason?: string;
  checkedAt: number;
}
