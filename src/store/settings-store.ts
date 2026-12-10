"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ChannelId = "email" | "linkedin" | "phone" | "whatsapp";

export interface ChannelSetting {
  enabled: boolean;
}

export type ReminderPreference = "in_app" | "daily_digest" | "off";

export interface SettingsState {
  channels: Record<ChannelId, ChannelSetting>;
  followUpCadenceDays: number[];
  allowedFollowUpChannels: ChannelId[];
  reminderPreference: ReminderPreference;
  maxFollowUps: number;
}

interface SettingsStore extends SettingsState {
  resetSettings: () => void;
  setChannelEnabled: (id: ChannelId, enabled: boolean) => void;
  setCadence: (days: number[]) => void;
  toggleFollowUpChannel: (id: ChannelId) => void;
  setReminderPreference: (pref: ReminderPreference) => void;
  setMaxFollowUps: (n: number) => void;
}

export const defaultSettings = (): SettingsState => ({
  channels: {
    email: { enabled: true },
    linkedin: { enabled: true },
    phone: { enabled: false },
    whatsapp: { enabled: false },
  },
  followUpCadenceDays: [3, 7, 14],
  allowedFollowUpChannels: ["email", "linkedin"],
  reminderPreference: "in_app",
  maxFollowUps: 3,
});

export function migrateSettings(persisted: unknown): SettingsState {
  const base = defaultSettings();
  try {
    const s = persisted as Partial<SettingsState> | null;
    if (!s || typeof s !== "object") return base;
    return {
      channels: { ...base.channels, ...(s.channels ?? {}) },
      followUpCadenceDays: Array.isArray(s.followUpCadenceDays)
        ? s.followUpCadenceDays.filter((n) => Number.isFinite(n))
        : base.followUpCadenceDays,
      allowedFollowUpChannels: Array.isArray(s.allowedFollowUpChannels)
        ? s.allowedFollowUpChannels
        : base.allowedFollowUpChannels,
      reminderPreference: s.reminderPreference ?? base.reminderPreference,
      maxFollowUps: Number.isFinite(s.maxFollowUps) ? (s.maxFollowUps as number) : base.maxFollowUps,
    };
  } catch {
    return base;
  }
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      ...defaultSettings(),
      resetSettings: () => set(defaultSettings()),
      setChannelEnabled: (id, enabled) =>
        set({ channels: { ...get().channels, [id]: { enabled } } }),
      setCadence: (days) => set({ followUpCadenceDays: days }),
      toggleFollowUpChannel: (id) => {
        const cur = get().allowedFollowUpChannels;
        set({
          allowedFollowUpChannels: cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id],
        });
      },
      setReminderPreference: (pref) => set({ reminderPreference: pref }),
      setMaxFollowUps: (n) => set({ maxFollowUps: Math.max(0, Math.min(10, n)) }),
    }),
    {
      name: "simpli-settings-store",
      version: 1,
      partialize: (s) => ({
        channels: s.channels,
        followUpCadenceDays: s.followUpCadenceDays,
        allowedFollowUpChannels: s.allowedFollowUpChannels,
        reminderPreference: s.reminderPreference,
        maxFollowUps: s.maxFollowUps,
      }),
      migrate: (persisted) => migrateSettings(persisted),
    }
  )
);
