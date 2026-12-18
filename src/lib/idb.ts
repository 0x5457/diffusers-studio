import { openDB, type IDBPDatabase } from "idb";
import type { GalleryItem } from "../engine/types";

const DB_NAME = "diffusers-studio";
const DB_VERSION = 1;
const GALLERY = "gallery";
const PREFERENCES = "preferences";

interface StudioDB {
  gallery: { key: string; value: GalleryItem };
  preferences: { key: string; value: unknown };
}

let dbPromise: Promise<IDBPDatabase<StudioDB>> | null = null;

function getDb(): Promise<IDBPDatabase<StudioDB>> {
  dbPromise ??= openDB<StudioDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(GALLERY)) db.createObjectStore(GALLERY, { keyPath: "id" });
      if (!db.objectStoreNames.contains(PREFERENCES)) db.createObjectStore(PREFERENCES);
    },
  });
  return dbPromise;
}

/** Durable gallery storage. Every call degrades gracefully when IndexedDB is blocked. */
export const studioDb = {
  async allGallery(): Promise<GalleryItem[]> {
    try {
      const db = await getDb();
      const items = await db.getAll(GALLERY);
      return items.sort((a, b) => b.createdAt - a.createdAt);
    } catch (error) {
      console.warn("Gallery could not be read from IndexedDB", error);
      return [];
    }
  },
  async putGallery(item: GalleryItem): Promise<boolean> {
    try {
      const db = await getDb();
      await db.put(GALLERY, item);
      return true;
    } catch (error) {
      console.warn("Gallery item could not be saved to IndexedDB", error);
      return false;
    }
  },
  async deleteGallery(id: string): Promise<void> {
    try {
      const db = await getDb();
      await db.delete(GALLERY, id);
    } catch (error) {
      console.warn("Gallery item could not be deleted from IndexedDB", error);
    }
  },
  async clearGallery(): Promise<void> {
    try {
      const db = await getDb();
      await db.clear(GALLERY);
    } catch (error) {
      console.warn("Gallery could not be cleared", error);
    }
  },
  async getPreference<T>(key: string): Promise<T | undefined> {
    try {
      const db = await getDb();
      return (await db.get(PREFERENCES, key)) as T | undefined;
    } catch {
      return undefined;
    }
  },
  async setPreference(key: string, value: unknown): Promise<void> {
    try {
      const db = await getDb();
      await db.put(PREFERENCES, value, key);
    } catch {
      // preferences are best-effort
    }
  },
};
