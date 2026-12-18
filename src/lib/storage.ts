import type { GalleryItem } from "../engine/types";

/** IndexedDB database owned by this app (gallery + preferences). Everything else is model/kernel cache. */
export const APP_DB_NAME = "diffusers-studio";

export interface DatabaseInfo {
  name: string;
  version: number | null;
  stores: string[];
  counts: Record<string, number>;
  /** True for the studio's own gallery database. */
  app: boolean;
}

export interface StorageReport {
  origin: string;
  usage: number | null;
  quota: number | null;
  indexedDBBytes: number | null;
  cacheStorageBytes: number | null;
  persisted: boolean | null;
  databases: DatabaseInfo[];
  cacheNames: string[];
  supported: boolean;
}

interface EstimateWithDetails {
  usage?: number;
  quota?: number;
  usageDetails?: { indexedDB?: number; caches?: number; [key: string]: number | undefined };
}

function inspectDatabase(name: string, isApp: boolean): Promise<DatabaseInfo> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (info: DatabaseInfo) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve(info);
    };
    const timer = window.setTimeout(() => finish({ name, version: null, stores: [], counts: {}, app: isApp }), 2500);
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(name);
    } catch {
      finish({ name, version: null, stores: [], counts: {}, app: isApp });
      return;
    }
    request.onerror = () => finish({ name, version: null, stores: [], counts: {}, app: isApp });
    request.onblocked = () => finish({ name, version: null, stores: [], counts: {}, app: isApp });
    request.onsuccess = () => {
      const db = request.result;
      const version = db.version;
      const stores = Array.from(db.objectStoreNames);
      if (!stores.length) {
        db.close();
        finish({ name, version, stores, counts: {}, app: isApp });
        return;
      }
      try {
        const tx = db.transaction(stores, "readonly");
        const counts: Record<string, number> = {};
        for (const store of stores) {
          const countRequest = tx.objectStore(store).count();
          countRequest.onsuccess = () => {
            counts[store] = countRequest.result;
          };
        }
        tx.oncomplete = () => {
          db.close();
          finish({ name, version, stores, counts, app: isApp });
        };
        tx.onerror = tx.onabort = () => {
          db.close();
          finish({ name, version, stores, counts, app: isApp });
        };
      } catch {
        db.close();
        finish({ name, version, stores, counts: {}, app: isApp });
      }
    };
  });
}

/** Reads what this origin keeps in IndexedDB and Cache Storage, plus the browser's quota estimate. */
export async function readStorageReport(): Promise<StorageReport> {
  const report: StorageReport = {
    origin: typeof location !== "undefined" ? location.origin : "",
    usage: null,
    quota: null,
    indexedDBBytes: null,
    cacheStorageBytes: null,
    persisted: null,
    databases: [],
    cacheNames: [],
    supported: typeof indexedDB !== "undefined",
  };
  if (typeof navigator === "undefined" || !navigator.storage) return report;

  try {
    // Chromium exposes per-storage breakdowns via usageDetails; other browsers ignore the argument.
    const estimateFn = navigator.storage.estimate as (options?: unknown) => Promise<EstimateWithDetails>;
    const estimate = await estimateFn.call(navigator.storage, { usageDetails: { indexedDB: true, caches: true } });
    report.usage = estimate.usage ?? null;
    report.quota = estimate.quota ?? null;
    report.indexedDBBytes = estimate.usageDetails?.indexedDB ?? null;
    report.cacheStorageBytes = estimate.usageDetails?.caches ?? null;
    if (report.indexedDBBytes === null && estimate.usageDetails) {
      report.indexedDBBytes = Object.entries(estimate.usageDetails)
        .filter(([key]) => key !== "caches")
        .reduce((sum, [, value]) => sum + (typeof value === "number" ? value : 0), 0);
    }
  } catch {
    // estimate is best-effort
  }

  try {
    report.persisted = (await navigator.storage.persisted?.()) ?? null;
  } catch {
    report.persisted = null;
  }

  try {
    const listed = (await indexedDB.databases?.()) ?? [];
    const infos = await Promise.all(listed.filter((db) => db.name).map((db) => inspectDatabase(db.name!, db.name === APP_DB_NAME)));
    report.databases = infos.sort((a, b) => Number(a.app) - Number(b.app) || a.name.localeCompare(b.name));
  } catch {
    report.databases = [];
  }

  try {
    report.cacheNames = (await caches.keys()).sort();
  } catch {
    report.cacheNames = [];
  }

  return report;
}

function deleteDatabase(name: string): Promise<"deleted" | "blocked" | "error"> {
  return new Promise((resolve) => {
    let settled = false;
    const settle = (result: "deleted" | "blocked" | "error") => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => settle("blocked"), 4000);
    try {
      const request = indexedDB.deleteDatabase(name);
      request.onsuccess = () => settle("deleted");
      request.onerror = () => settle("error");
      request.onblocked = () => settle("blocked");
    } catch {
      settle("error");
    }
  });
}

export interface ClearResult {
  deletedDatabases: string[];
  clearedCaches: string[];
  failed: string[];
  error?: string;
}

/**
 * Removes Diffusers.js weight caches (IndexedDB databases other than the app's gallery) and every
 * Cache Storage bucket (compiled kernels etc.). The caller must dispose the loaded pipeline first so
 * the library releases its database connections.
 */
export async function clearModelCache(): Promise<ClearResult> {
  const result: ClearResult = { deletedDatabases: [], clearedCaches: [], failed: [] };
  try {
    const listed = (await indexedDB.databases?.()) ?? [];
    for (const db of listed) {
      if (!db.name || db.name === APP_DB_NAME) continue;
      const outcome = await deleteDatabase(db.name);
      if (outcome === "deleted") result.deletedDatabases.push(db.name);
      else result.failed.push(db.name);
    }
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
  }
  try {
    for (const name of await caches.keys()) {
      try {
        if (await caches.delete(name)) result.clearedCaches.push(name);
        else result.failed.push(`cache:${name}`);
      } catch {
        result.failed.push(`cache:${name}`);
      }
    }
  } catch (error) {
    result.error ??= error instanceof Error ? error.message : String(error);
  }
  return result;
}

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

/** Exact byte size of everything the app itself stores for the gallery. */
export function gallerySizeBytes(items: GalleryItem[]): number {
  let total = 0;
  for (const item of items) {
    if (item.input?.blob) total += item.input.blob.size;
    for (const output of item.outputs) {
      if (output.kind === "image") total += output.blob.size + (output.thumb?.size ?? 0);
      else if (output.kind === "video") total += (output.blob?.size ?? 0) + output.poster.size + output.filmstrip.reduce((sum, blob) => sum + blob.size, 0);
      else total += output.blob.size;
    }
  }
  return total;
}

/** Deletes one model/kernel IndexedDB database (never the studio's gallery database). */
export async function deleteModelDatabase(name: string): Promise<"deleted" | "blocked" | "error" | "app"> {
  if (name === APP_DB_NAME) return "app";
  return deleteDatabase(name);
}

/** Deletes one Cache Storage bucket (compiled kernels). */
export async function deleteCacheBucket(name: string): Promise<boolean> {
  try {
    return await caches.delete(name);
  } catch {
    return false;
  }
}
