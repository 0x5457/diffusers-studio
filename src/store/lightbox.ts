import { create } from "zustand";
import type { GalleryItem } from "../engine/types";

interface LightboxState {
  items: GalleryItem[];
  index: number;
  open: (items: GalleryItem[], index: number) => void;
  close: () => void;
  next: () => void;
  prev: () => void;
  removeAt: (index: number) => void;
  patchAt: (index: number, patch: Partial<GalleryItem>) => void;
}

export const useLightboxStore = create<LightboxState>((set, get) => ({
  items: [],
  index: 0,
  open: (items, index) => set({ items, index: Math.max(0, Math.min(items.length - 1, index)) }),
  close: () => set({ items: [], index: 0 }),
  next: () => {
    const { items, index } = get();
    if (items.length > 1) set({ index: (index + 1) % items.length });
  },
  prev: () => {
    const { items, index } = get();
    if (items.length > 1) set({ index: (index - 1 + items.length) % items.length });
  },
  removeAt: (index) => {
    const items = get().items.filter((_, i) => i !== index);
    if (!items.length) {
      set({ items: [], index: 0 });
      return;
    }
    set({ items, index: Math.min(index, items.length - 1) });
  },
  patchAt: (index, patch) => {
    set((s) => ({ items: s.items.map((item, i) => (i === index ? { ...item, ...patch } : item)) }));
  },
}));

export function openLightbox(item: GalleryItem): void {
  useLightboxStore.getState().open([item], 0);
}
