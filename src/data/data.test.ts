import { describe, expect, it } from "vitest";
import { Blob as NodeBlob } from "node:buffer";
import { MEASURED_RUNS, TIMING_HINTS, timingHintFor } from "./benchmarks";
import { SHOWCASE_EXAMPLES, showcaseForTask } from "./showcase";
import { gallerySizeBytes } from "../lib/storage";
import { themeVars } from "../lib/theme";
import type { GalleryItem } from "../engine/types";

const blob = (size: number) => new NodeBlob([new Uint8Array(size)]) as unknown as Blob;

function item(partial: Partial<GalleryItem>): GalleryItem {
  return {
    id: "x",
    createdAt: 1,
    task: "image",
    modelId: "m",
    modelName: "Model",
    modelRepo: "org/model",
    pipeline: "P",
    durationMs: 1000,
    params: {},
    outputs: [],
    ...partial,
  };
}

describe("benchmark data", () => {
  it("exposes a timing hint only for measured checkpoints", () => {
    expect(timingHintFor("prism-ml/bonsai-image-ternary-4B-mlx-2bit")?.label).toContain("12 s");
    expect(timingHintFor("Wan-AI/Wan2.1-T2V-1.3B-Diffusers")).toBeNull();
    for (const hint of Object.values(TIMING_HINTS)) {
      expect(hint.label.length).toBeGreaterThan(2);
      expect(hint.detail).toMatch(/RTX 4060 Ti/);
    }
  });

  it("lists four measured scenarios with metrics and outcomes", () => {
    expect(MEASURED_RUNS).toHaveLength(4);
    expect(new Set(MEASURED_RUNS.map((r) => r.id)).size).toBe(4);
    for (const run of MEASURED_RUNS) {
      expect(run.metrics.length).toBeGreaterThanOrEqual(3);
      expect(run.outcome.length).toBeGreaterThan(10);
      expect(run.summary.length).toBeGreaterThan(30);
    }
  });
});

describe("showcase examples", () => {
  it("contains the three real runs with prompts, seeds and timings", () => {
    expect(SHOWCASE_EXAMPLES).toHaveLength(3);
    expect(showcaseForTask("image")).toHaveLength(3);
    expect(showcaseForTask("video")).toHaveLength(0);
    for (const example of SHOWCASE_EXAMPLES) {
      expect(example.seed).toBeGreaterThan(1000);
      expect(example.generationSeconds).toBeGreaterThan(5);
      expect(example.prompt.length).toBeGreaterThan(40);
      expect(example.image).toMatch(/\/showcase\/[a-z-]+\.webp$/);
      expect(example.measured).toBe(true);
      expect(example.settings.steps).toBe(4);
    }
    const seeds = SHOWCASE_EXAMPLES.map((e) => e.seed);
    expect(new Set(seeds).size).toBe(seeds.length);
  });
});

describe("gallerySizeBytes", () => {
  it("sums inputs, outputs, thumbnails, posters and filmstrips", () => {
    const items: GalleryItem[] = [
      item({
        task: "upscale",
        input: { blob: blob(100), width: 10, height: 10 },
        outputs: [{ kind: "image", blob: blob(1000), thumb: blob(80), width: 20, height: 20 }],
      }),
      item({
        outputs: [
          {
            kind: "video",
            blob: blob(2000),
            poster: blob(300),
            filmstrip: [blob(40), blob(50), blob(60)],
            width: 64,
            height: 64,
            fps: 16,
            frames: 17,
          },
        ],
      }),
      item({ outputs: [{ kind: "audio", blob: blob(500), peaks: [], duration: 1, sampleRate: 48000, channels: 2 }] }),
    ];
    expect(gallerySizeBytes(items)).toBe(100 + 1000 + 80 + 2000 + 300 + 40 + 50 + 60 + 500);
    expect(gallerySizeBytes([])).toBe(0);
  });
});

describe("themeVars", () => {
  it("maps task themes to accent CSS variables", () => {
    expect(themeVars({ accent: "#a78bfa", rgb: "167, 139, 250" })).toEqual({ "--accent": "#a78bfa", "--accent-rgb": "167, 139, 250" });
  });
});
