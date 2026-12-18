import { describe, expect, it } from "vitest";
import { LoadProgressTracker, type LoadSnapshot } from "./progress";

function makeTracker() {
  let now = 0;
  const updates: LoadSnapshot[] = [];
  const tracker = new LoadProgressTracker((snapshot) => updates.push(snapshot), {
    now: () => now,
    schedule: (cb) => cb(), // run synchronously for deterministic tests
  });
  return {
    tracker,
    updates,
    advance(ms: number) {
      now += ms;
    },
    at(ms: number) {
      now = ms;
    },
  };
}

describe("LoadProgressTracker", () => {
  it("aggregates bytes and components across events", () => {
    const { tracker, advance } = makeTracker();
    tracker.event({ phase: "open", component: "text_encoder" });
    tracker.event({ phase: "download", component: "text_encoder", loaded: 1_000_000, total: 4_000_000 });
    advance(1000);
    tracker.event({ phase: "download", component: "text_encoder", loaded: 3_000_000, total: 4_000_000 });
    let snap = tracker.snapshot();
    expect(snap.parts.map((p) => p.key)).toEqual(["text_encoder"]);
    expect(snap.parts[0]!.label).toBe("Text encoder");
    expect(snap.loadedBytes).toBe(3_000_000);
    expect(snap.totalBytes).toBe(4_000_000);
    expect(snap.fraction).toBeCloseTo(0.75, 5);
    expect(snap.rate).toBeGreaterThan(0);
    expect(snap.etaSeconds).toBeGreaterThan(0);

    tracker.event({ phase: "loaded", component: "text_encoder" });
    tracker.event({ phase: "open", component: "transformer" });
    tracker.event({ phase: "download", component: "transformer", loaded: 500, total: 1500 });
    snap = tracker.snapshot();
    expect(snap.parts[0]!.done).toBe(true);
    expect(snap.parts[1]!.label).toBe("Denoiser");
    expect(snap.totalBytes).toBe(4_001_500);
    expect(snap.loadedBytes).toBe(4_000_500);
    expect(snap.fraction).toBeCloseTo(4_000_500 / 4_001_500, 6);
  });

  it("reports an unknown total while a component has no byte total", () => {
    const { tracker } = makeTracker();
    tracker.event({ phase: "download", component: "transformer", loaded: 1000, total: 2000 });
    tracker.event({ phase: "download", component: "text_encoder", loaded: 100, total: null });
    const snap = tracker.snapshot();
    expect(snap.totalBytes).toBeNull();
    expect(snap.fraction).toBeNull();
  });

  it("uses processed tensor counts when bytes are unknown (Bonsai path)", () => {
    const { tracker } = makeTracker();
    tracker.event({ phase: "download", component: "transformer", loaded: 10, total: null, processed: 42 });
    const snap = tracker.snapshot();
    expect(snap.parts[0]!.processed).toBe(42);
    expect(snap.detail).toContain("42 tensors");
  });

  it("ignores cached bytes in the network rate", () => {
    const { tracker, advance } = makeTracker();
    tracker.event({ phase: "download", component: "vae", loaded: 5_000_000, total: 5_000_000, fromCache: true });
    advance(1000);
    tracker.event({ phase: "loaded", component: "vae" });
    const snap = tracker.snapshot();
    expect(snap.rate).toBe(0);
    expect(snap.parts[0]!.fromCache).toBe(true);
    expect(snap.parts[0]!.loaded).toBe(5_000_000);
  });

  it("never lets loaded bytes move backwards or exceed the total", () => {
    const { tracker } = makeTracker();
    tracker.event({ phase: "download", component: "vae", loaded: 500, total: 1000 });
    tracker.event({ phase: "download", component: "vae", loaded: 300, total: 1000 });
    expect(tracker.snapshot().parts[0]!.loaded).toBe(500);
    tracker.event({ phase: "download", component: "vae", loaded: 1400, total: 1000 });
    expect(tracker.snapshot().parts[0]!.loaded).toBe(1400);
    expect(tracker.snapshot().parts[0]!.total).toBe(1400);
  });

  it("tracks GPU residency counters and adapter notes", () => {
    const { tracker } = makeTracker();
    tracker.event({ phase: "download", component: "transformer", loaded: 10, total: 100, gpuLiveBytes: 2048, gpuPeakBytes: 4096 });
    tracker.note("Loading CausVid LoRA…");
    const snap = tracker.snapshot();
    expect(snap.gpuLiveBytes).toBe(2048);
    expect(snap.gpuPeakBytes).toBe(4096);
    expect(snap.message).toBe("Loading CausVid LoRA…");
  });

  it("marks everything loaded when all parts are done", () => {
    const { tracker } = makeTracker();
    tracker.event({ phase: "download", component: "vae", loaded: 100, total: 100 });
    tracker.event({ phase: "loaded", component: "vae" });
    expect(tracker.snapshot().message).toBe("Waking up the pipeline…");
  });
});
