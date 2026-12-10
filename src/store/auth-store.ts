"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  name: string;
  email: string;
  initials: string;
}

interface AuthStore {
  user: AuthUser | null;
  login: (email: string, password: string, name?: string) => boolean;
  logout: () => void;
}

function initialsFromName(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      user: {
        name: "Alex Rivera",
        email: "alex@simplicreative.com",
        initials: "AR",
      },
      login: (email, password, name) => {
        if (!email.trim() || !password.trim()) return false;
        const displayName =
          name?.trim() ||
          email
            .split("@")[0]
            .replace(/[._-]+/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase());
        set({
          user: {
            name: displayName,
            email: email.trim(),
            initials: initialsFromName(displayName) || "SC",
          },
        });
        return true;
      },
      logout: () => set({ user: null }),
    }),
    { name: "simpli-lead-gen-auth" }
  )
);
