import { quantLabel } from "../engine/catalog";
import type { GalleryItem, TaskId } from "../engine/types";
import { downloadBlob } from "./download";
import { formatElapsed, slugify } from "./format";
import { TIME_SIGNATURES, VOCAL_LANGUAGES } from "./prompts";

export const TASK_NAMES: Record<TaskId, string> = {
  image: "Text to image",
  edit: "Create & edit",
  upscale: "Super resolution",
  video: "Text to video",
  music: "Text to music",
};

export function primaryOutput(item: GalleryItem) {
  return item.outputs[0]!;
}

export function itemTitle(item: GalleryItem): string {
  if (item.prompt) return item.prompt;
  if (item.task === "upscale") {
    const scale = item.params.scale;
    return typeof scale === "number" && scale === 1 ? "Enhanced image" : `Upscaled ${String(scale ?? "")}×`;
  }
  return TASK_NAMES[item.task];
}

export function itemFilename(item: GalleryItem, extension: string): string {
  const base = slugify(item.prompt ?? itemTitle(item), 44);
  const seed = item.seed !== null && item.seed !== undefined ? `-${item.seed}` : "";
  return `${item.task}-${base}${seed}.${extension}`;
}

/** Download the primary artefact: PNG, MP4 (or poster PNG when MP4 is missing) or WAV. */
export function downloadItem(item: GalleryItem, which: "primary" | "poster" = "primary"): void {
  const output = primaryOutput(item);
  if (output.kind === "image") {
    downloadBlob(output.blob, itemFilename(item, "png"));
  } else if (output.kind === "video") {
    if (which === "primary" && output.blob) downloadBlob(output.blob, itemFilename(item, "mp4"));
    else downloadBlob(output.poster, itemFilename(item, "poster.png"));
  } else {
    downloadBlob(output.blob, itemFilename(item, "wav"));
  }
}

export interface ParamRow {
  label: string;
  value: string;
}

export function itemParamRows(item: GalleryItem): ParamRow[] {
  const p = item.params as Record<string, unknown>;
  const rows: ParamRow[] = [];
  const num = (key: string): number | undefined => (typeof p[key] === "number" ? (p[key] as number) : undefined);
  const str = (key: string): string | undefined => (typeof p[key] === "string" ? (p[key] as string) : undefined);
  const w = num("width");
  const h = num("height");

  if (item.task === "image" || item.task === "edit") {
    if (w && h) rows.push({ label: "Resolution", value: `${w} × ${h}` });
    const steps = num("steps");
    if (steps !== undefined) rows.push({ label: "Steps", value: String(steps) });
    if (item.task === "edit") {
      const guidance = num("guidance") ?? 1;
      rows.push({ label: "True CFG", value: guidance <= 1 ? "1 · skipped" : String(guidance) });
      const pictures = num("pictures");
      if (pictures) rows.push({ label: "Reference pictures", value: String(pictures) });
      const loraScale = num("loraScale");
      if (loraScale !== undefined) rows.push({ label: "LoRA strength", value: loraScale.toFixed(2) });
    }
    if (p.useLora === true) rows.push({ label: "Accelerator", value: "DMD2 2-step LoRA" });
    if (p.useLora === false) rows.push({ label: "Accelerator", value: "Off" });
    const gguf = str("ggufFile");
    if (gguf) rows.push({ label: "Denoiser quant", value: quantLabel(gguf) });
  } else if (item.task === "upscale") {
    const scale = num("scale");
    if (scale) rows.push({ label: "Scale", value: `${scale}×` });
    if (item.input) rows.push({ label: "Input", value: `${item.input.width} × ${item.input.height}` });
    const creativity = num("creativity");
    if (creativity !== undefined) rows.push({ label: "Creativity", value: `${creativity} / 8` });
    const overlap = num("overlap");
    if (overlap !== undefined) rows.push({ label: "Tile overlap", value: `${Math.round(overlap * 100)} %` });
  } else if (item.task === "video") {
    if (w && h) rows.push({ label: "Resolution", value: `${w} × ${h}` });
    const frames = num("frames");
    const fps = num("fps") ?? 16;
    if (frames) rows.push({ label: "Length", value: `${frames} frames · ${(frames / fps).toFixed(1)} s @ ${fps} fps` });
    const steps = num("steps");
    if (steps !== undefined) rows.push({ label: "Steps", value: String(steps) });
    const guidance = num("guidance");
    if (guidance !== undefined) rows.push({ label: "Guidance", value: guidance <= 1 ? "1 · skipped" : String(guidance) });
    if (p.useLora === true) rows.push({ label: "Accelerator", value: "CausVid 4-step LoRA (non-commercial)" });
    if (p.useLora === false) rows.push({ label: "Accelerator", value: "Off" });
    if (p.cache === true) rows.push({ label: "First-block cache", value: "On · 0.05" });
    if (p.halfPrecision === true) rows.push({ label: "Denoiser precision", value: "FP16" });
  } else if (item.task === "music") {
    const duration = num("duration");
    if (duration) rows.push({ label: "Duration", value: `${duration} s` });
    rows.push({ label: "Tempo", value: p.bpm === "auto" || p.bpm === undefined ? "Auto" : `${String(p.bpm)} BPM` });
    rows.push({ label: "Key", value: p.keyscale && p.keyscale !== "auto" ? String(p.keyscale) : "Auto" });
    const ts = str("timesignature");
    if (ts) rows.push({ label: "Time signature", value: TIME_SIGNATURES.find((t) => t.value === ts)?.label.split(" · ")[0] ?? ts });
    const lang = str("language");
    if (lang) rows.push({ label: "Vocals", value: VOCAL_LANGUAGES.find((l) => l.code === lang)?.label.split(" · ")[0] ?? lang });
    const steps = num("steps");
    if (steps !== undefined) rows.push({ label: "Steps", value: String(steps) });
  }

  if (item.seed !== null && item.seed !== undefined) rows.push({ label: "Seed", value: String(item.seed) });
  rows.push({ label: "Generation time", value: formatElapsed(item.durationMs / 1000) });
  return rows;
}

/** Short one-line facts for the result bar under the stage. */
export function itemQuickFacts(item: GalleryItem): string[] {
  const p = item.params as Record<string, unknown>;
  const num = (key: string): number | undefined => (typeof p[key] === "number" ? (p[key] as number) : undefined);
  const facts: string[] = [];
  if (item.task === "image" || item.task === "edit") {
    const w = num("width");
    const h = num("height");
    if (w && h) facts.push(`${w}×${h}`);
    if (num("steps") !== undefined) facts.push(`${num("steps")} steps`);
    if (item.task === "edit") {
      const g = num("guidance") ?? 1;
      facts.push(g > 1 ? `CFG ${g}` : "CFG off");
    }
  } else if (item.task === "upscale") {
    if (num("scale")) facts.push(`${num("scale")}× upscale`);
    if (num("creativity") !== undefined) facts.push(`creativity ${num("creativity")}/8`);
  } else if (item.task === "video") {
    const w = num("width");
    const h = num("height");
    if (w && h) facts.push(`${w}×${h}`);
    if (num("frames")) facts.push(`${num("frames")} frames`);
    if (num("steps") !== undefined) facts.push(`${num("steps")} steps`);
  } else {
    if (num("duration")) facts.push(`${num("duration")} s`);
    facts.push(p.bpm === "auto" || p.bpm === undefined ? "auto tempo" : `${String(p.bpm)} BPM`);
    if (p.keyscale && p.keyscale !== "auto") facts.push(String(p.keyscale));
  }
  return facts;
}
