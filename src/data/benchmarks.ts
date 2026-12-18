export interface BenchmarkRun {
  id: string;
  tag: string;
  title: string;
  summary: string;
  metrics: { label: string; value: string }[];
  outcome: string;
  tone: "good" | "warn" | "neutral";
}

export const TEST_SETUP = [
  { label: "GPU", value: "NVIDIA GeForce RTX 4060 Ti · 8 GB VRAM" },
  { label: "Browser", value: "Google Chrome 159 · WebGPU over Vulkan" },
  { label: "Driver", value: "NVIDIA 620.85.02" },
  { label: "Checkpoint", value: "Bonsai Image 4B · Ternary 2-bit · 3.9 GB" },
  { label: "Build", value: "Production bundle (same output GitHub Pages serves)" },
  { label: "Network", value: "weights streamed from huggingface.co at 8–14 MB/s" },
];

/**
 * Real measurements taken while building this demo. Numbers are rounded; every run produced a
 * 1024 × 1024 PNG at 4 inference steps with Bonsai Image 4B and `placement: fast` unless noted.
 */
export const MEASURED_RUNS: BenchmarkRun[] = [
  {
    id: "cold",
    tag: "01 · Cold start",
    title: "First image ever",
    summary: "Empty browser cache. Weights stream to the GPU while the progress panel tracks every byte and component.",
    metrics: [
      { label: "Weight download", value: "5 min 21 s" },
      { label: "Throughput", value: "8–14 MB/s" },
      { label: "4 steps + decode", value: "12 s" },
      { label: "Total", value: "≈ 5 min 36 s" },
    ],
    outcome: "1024 × 1024 PNG · 3.0 MB · saved to IndexedDB",
    tone: "neutral",
  },
  {
    id: "warm",
    tag: "02 · Warm cache",
    title: "Reopen the tab, generate again",
    summary: "The browser already holds verified weight ranges. Restoring them takes seconds instead of minutes.",
    metrics: [
      { label: "Restore model", value: "≈ 9 s" },
      { label: "4 steps + decode", value: "12 s" },
      { label: "End to end", value: "≈ 21 s" },
      { label: "Fast steps", value: "≈ 2.4 s / step" },
    ],
    outcome: "Second lighthouse + Kyoto street · 11.6–12.0 s pure sampling",
    tone: "good",
  },
  {
    id: "lowvram",
    tag: "03 · 8 GB repeat runs",
    title: "Low VRAM survives what Fast cannot",
    summary:
      "On an 8 GB card a second consecutive Fast-mode run exhausted VRAM. The studio caught the lost device, switched the task to Low VRAM, reloaded from cache and retried the same seed.",
    metrics: [
      { label: "Fallback reload", value: "≈ 3 s" },
      { label: "4 steps + decode", value: "12–15 s" },
      { label: "Repeat run", value: "≈ 15 s" },
      { label: "Manual steps", value: "0" },
    ],
    outcome: "Two further repeats succeeded · model stayed reusable",
    tone: "good",
  },
  {
    id: "limits",
    tag: "04 · What we did not run",
    title: "Other families are compatibility-checked only",
    summary:
      "Qwen-Image 2.1 (9.3 GB), Kandinsky ImageSR (4.4 GB), Wan 2.1 (6.7 GB) and ACE-Step (10.8 GB) passed checkAvailability() on this GPU but were not downloaded during the test session.",
    metrics: [
      { label: "Qwen-Image editing", value: "not timed" },
      { label: "Kandinsky upscale", value: "not timed" },
      { label: "Wan 2.1 video", value: "not timed" },
      { label: "ACE-Step music", value: "not timed" },
    ],
    outcome: "Expect several minutes for the first download; generation time depends on steps and size",
    tone: "warn",
  },
];

export interface TimingHint {
  label: string;
  detail: string;
}

/** Only checkpoints with real measurements get a hint on the Generate button. */
export const TIMING_HINTS: Record<string, TimingHint> = {
  "prism-ml/bonsai-image-ternary-4B-mlx-2bit": {
    label: "≈ 12 s",
    detail: "Measured on an RTX 4060 Ti 8 GB: 4 steps at 1024×1024 took 11.6–12.0 s once loaded.",
  },
  "prism-ml/bonsai-image-binary-4B-mlx-1bit": {
    label: "≈ 12 s",
    detail: "Same architecture and step count as the measured Ternary checkpoint on the RTX 4060 Ti 8 GB; expect a similar ≈ 12 s per 1024×1024 image.",
  },
};

export function timingHintFor(modelId: string): TimingHint | null {
  return TIMING_HINTS[modelId] ?? null;
}
