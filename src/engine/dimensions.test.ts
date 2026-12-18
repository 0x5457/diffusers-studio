import { describe, expect, it } from "vitest";
import { computeDimensions, fitAspectArea, getAspect } from "./dimensions";

describe("computeDimensions", () => {
  const base = { base: 1024, multiple: 16, min: 256, max: 2048 };

  it("returns a square for 1:1", () => {
    expect(computeDimensions(getAspect("1:1"), base)).toEqual({ width: 1024, height: 1024 });
  });

  it("keeps roughly the base² pixel budget for other ratios", () => {
    const wide = computeDimensions(getAspect("16:9"), base);
    expect(wide.width).toBeGreaterThan(wide.height);
    expect(wide.width % 16).toBe(0);
    expect(wide.height % 16).toBe(0);
    expect(wide.width).toBe(1360);
    expect(wide.height).toBe(768);
    const tall = computeDimensions(getAspect("9:16"), base);
    expect(tall).toEqual({ width: 768, height: 1360 });
  });

  it("snaps to model strides (32 for Qwen-Image, 8 for DreamLite)", () => {
    const qwen = computeDimensions({ w: 4, h: 3 }, { ...base, multiple: 32, base: 1024, min: 512 });
    expect(qwen.width % 32).toBe(0);
    expect(qwen.height % 32).toBe(0);
    const dream = computeDimensions({ w: 3, h: 2 }, { ...base, multiple: 8, base: 768 });
    expect(dream.width % 8).toBe(0);
    expect(dream.height % 8).toBe(0);
  });

  it("clamps to the allowed range", () => {
    const small = computeDimensions({ w: 1, h: 1 }, { base: 64, multiple: 16, min: 256, max: 2048 });
    expect(small).toEqual({ width: 256, height: 256 });
    const huge = computeDimensions({ w: 1, h: 1 }, { base: 8192, multiple: 16, min: 256, max: 2048 });
    expect(huge).toEqual({ width: 2048, height: 2048 });
  });

  it("respects a maximum pixel area", () => {
    const out = computeDimensions(getAspect("16:9"), { base: 4096, multiple: 16, min: 256, max: 8192, maxArea: 4096 * 4096 });
    expect(out.width * out.height).toBeLessThanOrEqual(4096 * 4096);
    expect(out.width % 16).toBe(0);
    expect(out.height % 16).toBe(0);
  });
});

describe("fitAspectArea", () => {
  it("uses round-half-even to a 32 px stride, like Diffusers' calculate_dimensions", () => {
    expect(fitAspectArea(1024 * 1024, 1, 32, 512, 2048)).toEqual({ width: 1024, height: 1024 });
    const wide = fitAspectArea(1024 * 1024, 16 / 9, 32, 512, 2048);
    expect(wide.width % 32).toBe(0);
    expect(wide.height % 32).toBe(0);
    expect(wide.width / wide.height).toBeCloseTo(16 / 9, 1);
  });

  it("handles degenerate ratios without throwing", () => {
    const out = fitAspectArea(1024 * 1024, 0, 32, 512, 2048);
    expect(out.width).toBeGreaterThan(0);
    expect(out.height).toBeGreaterThan(0);
    const nan = fitAspectArea(1024 * 1024, Number.NaN, 32, 512, 2048);
    expect(nan).toEqual({ width: 1024, height: 1024 });
  });

  it("clamps extremely elongated pictures into the supported window", () => {
    const out = fitAspectArea(1024 * 1024, 12, 32, 512, 2048);
    expect(out.width).toBeLessThanOrEqual(2048);
    expect(out.height).toBeGreaterThanOrEqual(512);
  });
});

