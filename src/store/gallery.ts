import { create } from "zustand";
import type { GalleryItem, TaskId } from "../engine/types";
import { studioDb } from "../lib/idb";

export type GalleryFilter = "all" | TaskId | "favorite";

interface GalleryState {
  items: GalleryItem[];
  loaded: boolean;
  filter: GalleryFilter;
  init: () => Promise<void>;
  add: (item: GalleryItem) => Promise<void>;
  remove: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  clear: () => Promise<void>;
  setFilter: (filter: GalleryFilter) => void;
}

export const useGalleryStore = create<GalleryState>((set, get) => ({
  items: [],
  loaded: false,
  filter: "all",

  init: async () => {
    if (get().loaded) return;
    const items = await studioDb.allGallery();
    set({ items, loaded: true });
  },

  add: async (item) => {
    set((s) => ({ items: [item, ...s.items.filter((existing) => existing.id !== item.id)] }));
    await studioDb.putGallery(item);
  },

  remove: async (id) => {
    set((s) => ({ items: s.items.filter((item) => item.id !== id) }));
    await studioDb.deleteGallery(id);
  },

  toggleFavorite: async (id) => {
    let updated: GalleryItem | undefined;
    set((s) => ({
      items: s.items.map((item) => {
        if (item.id !== id) return item;
        updated = { ...item, favorite: !item.favorite };
        return updated;
      }),
    }));
    if (updated) await studioDb.putGallery(updated);
  },

  clear: async () => {
    set({ items: [] });
    await studioDb.clearGallery();
  },

  setFilter: (filter) => set({ filter }),
}));

export function filterGallery(items: GalleryItem[], filter: GalleryFilter): GalleryItem[] {
  if (filter === "all") return items;
  if (filter === "favorite") return items.filter((item) => item.favorite);
  return items.filter((item) => item.task === filter);
}
