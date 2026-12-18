import { clamp } from "../lib/format";

export interface AspectPreset {
  id: string;
  label: string;
  name: string;
  w: number;
  h: number;
}

export const ASPECTS: AspectPreset[] = [
  { id: "1:1", label: "1:1", name: "Square", w: 1, h: 1 },
  { id: "4:3", label: "4:3", name: "Landscape", w: 4, h: 3 },
  { id: "3:4", label: "3:4", name: "Portrait", w: 3, h: 4 },
  { id: "16:9", label: "16:9", name: "Wide", w: 16, h: 9 },
  { id: "9:16", label: "9:16", name: "Tall", w: 9, h: 16 },
];

export function getAspect(id: string): AspectPreset {
  return ASPECTS.find((a) => a.id === id) ?? ASPECTS[0]!;
}

export interface DimensionOptions {
  /** Square side at 1:1: the output is roughly base × base pixels whatever the aspect. */
  base: number;
  multiple: number;
  min: number;
  max: number;
  maxArea?: number;
}

function snapDown(value: number, multiple: number, min: number, max: number): number {
  const clamped = clamp(Math.round(value / multiple) * multiple, min, max);
  return Math.max(multiple, Math.floor(clamped / multiple) * multiple);
}

/** Width and height for an aspect ratio and target square size, aligned to the model's stride. */
export function computeDimensions(aspect: AspectPreset | { w: number; h: number }, opts: DimensionOptions): { width: number; height: number } {
  const { base, multiple, min, max, maxArea } = opts;
  const minAligned = Math.ceil(min / multiple) * multiple;
  const maxAligned = Math.floor(max / multiple) * multiple;
  const limit = (v: number) => snapDown(v, multiple, Math.min(minAligned, maxAligned), maxAligned);
  let width = limit(base * Math.sqrt(aspect.w / aspect.h));
  let height = limit(base * Math.sqrt(aspect.h / aspect.w));
  if (maxArea && width * height > maxArea) {
    const factor = Math.sqrt(maxArea / (width * height));
    width = limit(width * factor);
    height = limit(height * factor);
  }
  return { width, height };
}

function roundHalfEven(x: number): number {
  const floor = Math.floor(x);
  const diff = x - floor;
  if (diff !== 0.5) return Math.round(x);
  return floor % 2 === 0 ? floor : floor + 1;
}

/**
 * Diffusers' `calculate_dimensions(target_area, ratio)`: the size nearest a target pixel area with a
 * given width/height ratio, snapped to a stride. Used for "match picture" aspect ratios.
 */
export function fitAspectArea(
  targetArea: number,
  ratio: number,
  multiple = 32,
  min = 256,
  max = 2048,
): { width: number; height: number } {
  const safeRatio = clamp(Number.isFinite(ratio) && ratio > 0 ? ratio : 1, 0.05, 20);
  const rawW = Math.sqrt(targetArea * safeRatio);
  const rawH = rawW / safeRatio;
  const minAligned = Math.ceil(min / multiple) * multiple;
  const maxAligned = Math.floor(max / multiple) * multiple;
  const snap = (v: number) => clamp(roundHalfEven(v / multiple) * multiple, Math.min(minAligned, maxAligned), maxAligned);
  return { width: snap(rawW), height: snap(rawH) };
}

