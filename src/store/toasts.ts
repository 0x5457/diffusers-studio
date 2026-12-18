import { create } from "zustand";
import { uid } from "../lib/format";

export type ToastKind = "info" | "success" | "warning" | "error";

export interface ToastItem {
  id: string;
  kind: ToastKind;
  title: string;
  message?: string;
  createdAt: number;
}

interface ToastState {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, "id" | "createdAt">) => string;
  dismiss: (id: string) => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (toast) => {
    const id = uid("toast");
    set((s) => ({ toasts: [...s.toasts.slice(-3), { ...toast, id, createdAt: Date.now() }] }));
    return id;
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

export const toast = {
  info: (title: string, message?: string) => useToastStore.getState().push({ kind: "info", title, message }),
  success: (title: string, message?: string) => useToastStore.getState().push({ kind: "success", title, message }),
  warning: (title: string, message?: string) => useToastStore.getState().push({ kind: "warning", title, message }),
  error: (title: string, message?: string) => useToastStore.getState().push({ kind: "error", title, message }),
};
