import type * as DiffusersNamespace from "@huggingface/diffusers";

export type DiffusersModule = typeof DiffusersNamespace;

let modulePromise: Promise<DiffusersModule> | null = null;

/**
 * Diffusers.js is a large WebGPU runtime, so it lives in its own chunk and is only
 * fetched when the studio actually needs it (availability checks, loading, generating).
 */
export function loadDiffusers(): Promise<DiffusersModule> {
  modulePromise ??= import("@huggingface/diffusers");
  return modulePromise;
}

/** Warm the chunk once the browser is idle, without blocking first paint. */
export function prefetchDiffusers(): void {
  if (typeof window === "undefined") return;
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
  const start = () => void loadDiffusers().catch(() => undefined);
  if (idle) idle(start, { timeout: 4000 });
  else globalThis.setTimeout(start, 1800);
}
