import { describe, expect, it } from "vitest";
import { clamp, errorMessage, formatBytes, formatClock, formatElapsed, formatEta, formatRelativeTime, isAbortError, slugify } from "./format";
import { computeWaveformPeaks } from "./audio";
import { randomPrompt, SONG_PRESETS, IMAGE_PROMPTS, VIDEO_PROMPTS, EDIT_PROMPTS, KEY_SCALES } from "./prompts";

describe("format helpers", () => {
  it("formats bytes with sensible units", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1.0 KB");
    expect(formatBytes(3.9e9)).toBe("3.9 GB");
    expect(formatBytes(2_100_000_000)).toBe("2.1 GB");
    expect(formatBytes(150_000)).toBe("150 KB");
    expect(formatBytes(null)).toBe("—");
    expect(formatBytes(-5)).toBe("—");
  });

  it("formats clocks, elapsed times and ETAs", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(3661)).toBe("1:01:01");
    expect(formatElapsed(0.42)).toBe("0.4 s");
    expect(formatElapsed(12.8)).toBe("13 s");
    expect(formatElapsed(125)).toBe("2 min 05 s");
    expect(formatEta(3)).toBe("a few seconds left");
    expect(formatEta(42)).toBe("about 40 s left");
    expect(formatEta(125)).toBe("about 2 min left");
    expect(formatEta(null)).toBe("");
  });

  it("formats relative timestamps", () => {
    const now = 1_700_000_000_000;
    expect(formatRelativeTime(now - 10_000, now)).toBe("just now");
    expect(formatRelativeTime(now - 5 * 60_000, now)).toBe("5 min ago");
    expect(formatRelativeTime(now - 3 * 3600_000, now)).toBe("3 h ago");
    expect(formatRelativeTime(now - 26 * 3600_000, now)).toBe("yesterday");
    expect(formatRelativeTime(now - 4 * 24 * 3600_000, now)).toBe("4 days ago");
  });

  it("slugifies prompts for safe filenames", () => {
    expect(slugify("A Lighthouse at Dusk, oil painting!")).toBe("a-lighthouse-at-dusk-oil-painting");
    expect(slugify("   ")).toBe("diffusers-studio");
    expect(slugify("日本語")).toBe("diffusers-studio");
    expect(slugify("a".repeat(80)).length).toBeLessThanOrEqual(48);
  });

  it("detects abort errors and clamps values", () => {
    const abort = new DOMException("Cancelled by user", "AbortError");
    expect(isAbortError(abort)).toBe(true);
    expect(isAbortError(new Error("Generation was aborted"))).toBe(true);
    expect(isAbortError(new Error("boom"))).toBe(false);
    expect(clamp(12, 0, 10)).toBe(10);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(errorMessage(new Error("broken"))).toBe("broken");
  });
});

describe("computeWaveformPeaks", () => {
  it("returns a normalised, fixed-length envelope", () => {
    const samples = new Float32Array(4000 * 2);
    for (let i = 0; i < 4000; i += 1) {
      const amp = (i < 2000 ? 0.25 : 0.9) * Math.sin(i / 7);
      samples[2 * i] = amp;
      samples[2 * i + 1] = amp * 0.5;
    }
    const peaks = computeWaveformPeaks(samples, 2, 64);
    expect(peaks).toHaveLength(64);
    expect(Math.max(...peaks)).toBeCloseTo(1, 5);
    expect(Math.min(...peaks)).toBeGreaterThanOrEqual(0);
    const firstHalf = peaks.slice(0, 32).reduce((a, b) => a + b, 0) / 32;
    const secondHalf = peaks.slice(32).reduce((a, b) => a + b, 0) / 32;
    expect(secondHalf).toBeGreaterThan(firstHalf);
  });

  it("handles silence and empty input gracefully", () => {
    const silence = computeWaveformPeaks(new Float32Array(1000), 1, 16);
    expect(silence).toHaveLength(16);
    expect(silence.every((v) => v === 0)).toBe(true);
    expect(computeWaveformPeaks(new Float32Array(0), 2, 8)).toEqual(new Array(8).fill(0));
  });

  it("is deterministic", () => {
    const samples = new Float32Array(2000).map((_, i) => Math.sin(i / 11));
    expect(computeWaveformPeaks(samples, 1, 40)).toEqual(computeWaveformPeaks(samples, 1, 40));
  });
});

describe("prompt presets", () => {
  it("keeps labels unique across every prompt list", () => {
    for (const list of [IMAGE_PROMPTS, EDIT_PROMPTS, VIDEO_PROMPTS, SONG_PRESETS]) {
      const labels = list.map((p) => p.label);
      expect(new Set(labels).size).toBe(labels.length);
      expect(labels.length).toBeGreaterThanOrEqual(5);
    }
  });

  it("structures song starters with sections and valid metadata", () => {
    for (const preset of SONG_PRESETS) {
      expect(preset.style.length).toBeGreaterThan(20);
      expect(KEY_SCALES).toContain(preset.keyscale);
      expect(preset.bpm).toBeGreaterThanOrEqual(50);
      expect(preset.bpm).toBeLessThanOrEqual(180);
      expect(["2", "3", "4", "6"]).toContain(preset.timesignature);
      if (!preset.instrumental) expect(preset.lyrics).toMatch(/\[(Verse|Chorus)\]/);
    }
    const instrumental = SONG_PRESETS.find((p) => p.instrumental);
    expect(instrumental?.lyrics).toBe("");
  });

  it("builds prompts deterministically from an rng", () => {
    const a = randomPrompt("image", () => 0.1);
    const b = randomPrompt("image", () => 0.1);
    expect(a).toBe(b);
    expect(a.length).toBeGreaterThan(30);
    const video = randomPrompt("video", () => 0.42);
    expect(video.length).toBeGreaterThan(40);
    expect(video.endsWith(".")).toBe(true);
    expect(EDIT_PROMPTS.map((p) => p.text)).toContain(randomPrompt("edit", () => 0));
  });
});
