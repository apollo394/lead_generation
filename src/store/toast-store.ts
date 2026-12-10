"use client";

import { create } from "zustand";

export interface Toast {
  id: number;
  title: string;
  description?: string;
  href?: string;
  hrefLabel?: string;
  tone?: "success" | "info" | "warning";
}

interface ToastStore {
  toasts: Toast[];
  push: (toast: Omit<Toast, "id">, ttlMs?: number) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

/** Ephemeral UI notifications (not persisted). */
export const useToastStore = create<ToastStore>()((set, get) => ({
  toasts: [],
  push: (toast, ttlMs = 9000) => {
    const id = nextId++;
    set({ toasts: [...get().toasts, { ...toast, id }] });
    setTimeout(() => get().dismiss(id), ttlMs);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
