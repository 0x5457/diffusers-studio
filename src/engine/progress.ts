import type { LoadProgressEvent } from "@huggingface/diffusers";
import { formatBytes, formatEta } from "../lib/format";

export const COMPONENT_LABELS: Record<string, string> = {
  transformer: "Denoiser",
  unet: "Denoiser",
  text_encoder: "Text encoder",
  vae: "VAE",
  condition_encoder: "Condition encoder",
  lora: "LoRA",
};

export function componentLabel(component: string | undefined): string {
  if (!component) return "Model";
  return COMPONENT_LABELS[component] ?? component.replace(/_/g, " ");
}

export interface LoadPart {
  key: string;
  label: string;
  loaded: number;
  total: number | null;
  done: boolean;
  fromCache: boolean;
  processed?: number;
  phase: string;
}

export interface LoadSnapshot {
  parts: LoadPart[];
  loadedBytes: number;
  totalBytes: number | null;
  /** 0..1, or null while the total is unknown. */
  fraction: number | null;
  /** Bytes per second from the network, smoothed over a few seconds. */
  rate: number;
  etaSeconds: number | null;
  message: string;
  detail: string | null;
  activeComponent: string | null;
  gpuLiveBytes: number | null;
  gpuPeakBytes: number | null;
}

type Scheduler = (cb: () => void) => void;

const defaultScheduler: Scheduler = (cb) => {
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => cb());
  else setTimeout(cb, 32);
};

/**
 * Consumes Diffusers.js `progress_callback` load events and turns them into a stable snapshot
 * for the UI, throttled to animation frames. Handles unknown totals, cache hits, multiple
 * components and GPU residency counters.
 */
export class LoadProgressTracker {
  #parts = new Map<string, LoadPart>();
  #order: string[] = [];
  #phaseMessage = "Preparing checkpoint…";
  #active: string | null = null;
  #networkBytes = 0;
  #samples: Array<[number, number]> = [];
  #gpuLive: number | null = null;
  #gpuPeak: number | null = null;
  #noteMessage: string | null = null;
  #lastByteAt = 0;
  #snapshot: LoadSnapshot;
  #dirty = false;
  #scheduled = false;
  #onUpdate: (snapshot: LoadSnapshot) => void;
  #now: () => number;
  #schedule: Scheduler;

  constructor(onUpdate: (snapshot: LoadSnapshot) => void, options: { now?: () => number; schedule?: Scheduler } = {}) {
    this.#onUpdate = onUpdate;
    this.#now = options.now ?? (() => performance.now());
    this.#schedule = options.schedule ?? defaultScheduler;
    this.#snapshot = this.#build();
  }

  event(e: LoadProgressEvent): void {
    const now = this.#now();
    if (typeof e.gpuLiveBytes === "number") this.#gpuLive = e.gpuLiveBytes;
    if (typeof e.gpuPeakBytes === "number") this.#gpuPeak = e.gpuPeakBytes;
    const comp = e.component;
    this.#noteMessage = null;
    switch (e.phase) {
      case "init":
        this.#phaseMessage = "Preparing checkpoint…";
        break;
      case "support-check":
        this.#phaseMessage = "Checking device limits…";
        break;
      case "tokenizer":
        this.#phaseMessage = "Reading tokenizer…";
        break;
      case "open": {
        if (comp) {
          const part = this.#ensure(comp);
          part.phase = "open";
          this.#active = comp;
        }
        break;
      }
      case "download": {
        if (comp) {
          const part = this.#ensure(comp);
          part.phase = "download";
          this.#active = comp;
          if (typeof e.loaded === "number" && Number.isFinite(e.loaded)) {
            const prev = part.loaded;
            const next = Math.max(prev, e.loaded);
            if (next > prev && !e.fromCache) {
              this.#networkBytes += next - prev;
              this.#lastByteAt = now;
              this.#samples.push([now, this.#networkBytes]);
            }
            part.loaded = next;
          }
          if (typeof e.total === "number" && Number.isFinite(e.total) && e.total > 0) {
            part.total = Math.max(part.total ?? 0, e.total);
            if (part.loaded > part.total) part.total = part.loaded;
          }
          if (typeof e.processed === "number") part.processed = e.processed;
          if (e.fromCache) part.fromCache = true;
        }
        break;
      }
      case "loaded": {
        if (comp) {
          const part = this.#ensure(comp);
          part.done = true;
          part.phase = "loaded";
          if (part.total !== null) part.loaded = part.total;
          if (this.#active === comp) this.#active = null;
        }
        break;
      }
      default:
        break;
    }
    this.#markDirty();
  }

  /** Force the active component label, e.g. while loading an adapter after the checkpoint. */
  note(message: string): void {
    this.#noteMessage = message;
    this.#markDirty();
  }

  snapshot(): LoadSnapshot {
    this.#snapshot = this.#build();
    return this.#snapshot;
  }

  flush(): void {
    this.#scheduled = false;
    this.#dirty = false;
    this.#onUpdate(this.snapshot());
  }

  #ensure(comp: string): LoadPart {
    let part = this.#parts.get(comp);
    if (!part) {
      part = { key: comp, label: componentLabel(comp), loaded: 0, total: null, done: false, fromCache: false, phase: "open" };
      this.#parts.set(comp, part);
      this.#order.push(comp);
    }
    return part;
  }

  #markDirty(): void {
    this.#dirty = true;
    if (this.#scheduled) return;
    this.#scheduled = true;
    this.#schedule(() => {
      if (this.#dirty) this.flush();
    });
  }

  #rate(now: number): number {
    while (this.#samples.length > 0 && now - this.#samples[0]![0] > 5000) this.#samples.shift();
    if (this.#samples.length < 2) return 0;
    if (now - this.#lastByteAt > 2500) return 0;
    const [t0, b0] = this.#samples[0]!;
    const [t1, b1] = this.#samples[this.#samples.length - 1]!;
    const span = t1 - t0;
    if (span < 500) return 0;
    return Math.max(0, ((b1 - b0) * 1000) / span);
  }

  #build(): LoadSnapshot {
    const now = this.#now();
    const parts = this.#order.map((k) => ({ ...this.#parts.get(k)! }));
    const loadedBytes = parts.reduce((sum, p) => sum + p.loaded, 0);
    const hasUnknownTotal = parts.some((p) => p.total === null && !p.done);
    const totalBytes = hasUnknownTotal ? null : parts.reduce((sum, p) => sum + (p.total ?? 0), 0);
    const fraction = totalBytes && totalBytes > 0 ? Math.min(1, loadedBytes / totalBytes) : null;
    const rate = this.#rate(now);
    const activePart = this.#active ? parts.find((p) => p.key === this.#active) ?? null : null;
    let etaSeconds: number | null = null;
    if (rate > 0 && fraction !== null && totalBytes !== null) {
      etaSeconds = Math.max(0, (totalBytes - loadedBytes) / rate);
    } else if (rate > 0 && activePart?.total) {
      etaSeconds = Math.max(0, (activePart.total - activePart.loaded) / rate);
    }
    let message = this.#noteMessage ?? this.#phaseMessage;
    let detail: string | null = null;
    if (this.#noteMessage) {
      // An explicit adapter/loader note takes precedence over the weight stream headline.
    } else if (activePart) {
      if (activePart.phase === "open") message = `Preparing ${activePart.label.toLowerCase()}`;
      else if (activePart.fromCache && activePart.loaded === 0) message = `Restoring ${activePart.label.toLowerCase()} from cache`;
      else message = `Downloading ${activePart.label.toLowerCase()}`;
      if (typeof activePart.processed === "number" && activePart.total === null) {
        detail = `${activePart.processed.toLocaleString("en-US")} tensors prepared`;
      } else if (activePart.loaded > 0 || activePart.total) {
        const size = activePart.total ? `${formatBytes(activePart.loaded)} of ${formatBytes(activePart.total)}` : formatBytes(activePart.loaded);
        detail = rate > 0 ? `${size} · ${formatBytes(rate)}/s` : size;
      }
    } else if (parts.length > 0 && parts.every((p) => p.done)) {
      message = "Waking up the pipeline…";
    }
    const eta = formatEta(etaSeconds);
    return {
      parts,
      loadedBytes,
      totalBytes,
      fraction,
      rate,
      etaSeconds,
      message,
      detail: detail ? (eta ? `${detail} · ${eta}` : detail) : null,
      activeComponent: this.#active,
      gpuLiveBytes: this.#gpuLive,
      gpuPeakBytes: this.#gpuPeak,
    };
  }
}
