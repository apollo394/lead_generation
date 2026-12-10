"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CronSchedule, DiscoveryJobRun, ImportBatch } from "@/types";
import { computeNextRun } from "@/services/discovery/schedule";

export const MAX_RUN_HISTORY = 50;
export const JOB_STORE_VERSION = 1;

interface JobStore {
  schedules: CronSchedule[];
  runs: DiscoveryJobRun[];
  batches: ImportBatch[];
  resetJobs: () => void;
  addRun: (run: DiscoveryJobRun) => void;
  addSchedule: (schedule: CronSchedule) => void;
  updateSchedule: (id: string, patch: Partial<CronSchedule>) => void;
  deleteSchedule: (id: string) => void;
  toggleSchedule: (id: string) => void;
  /** Stamp lastRun and move nextRun forward after a run (manual "run now" or catch-up). */
  markScheduleRan: (id: string, summary: string, at?: Date) => void;
  addBatch: (batch: ImportBatch) => void;
}

export function migrateJobState(persisted: unknown) {
  const empty = { schedules: [], runs: [], batches: [] };
  try {
    const s = persisted as Partial<JobStore> | null;
    if (!s) return empty;
    return {
      schedules: Array.isArray(s.schedules) ? s.schedules : [],
      runs: Array.isArray(s.runs) ? s.runs.slice(0, MAX_RUN_HISTORY) : [],
      batches: Array.isArray(s.batches) ? s.batches : [],
    };
  } catch {
    return empty;
  }
}

export const useJobStore = create<JobStore>()(
  persist(
    (set, get) => ({
      schedules: [],
      runs: [],
      batches: [],
      resetJobs: () => set({ schedules: [], runs: [], batches: [] }),
      addRun: (run) => set({ runs: [run, ...get().runs].slice(0, MAX_RUN_HISTORY) }),
      addSchedule: (schedule) => set({ schedules: [...get().schedules, schedule] }),
      updateSchedule: (id, patch) =>
        set({
          schedules: get().schedules.map((s) => {
            if (s.id !== id) return s;
            const next = { ...s, ...patch };
            return {
              ...next,
              nextRun: next.enabled ? computeNextRun(next) : undefined,
            };
          }),
        }),
      deleteSchedule: (id) => set({ schedules: get().schedules.filter((s) => s.id !== id) }),
      toggleSchedule: (id) =>
        set({
          schedules: get().schedules.map((s) => {
            if (s.id !== id) return s;
            const enabled = !s.enabled;
            return { ...s, enabled, nextRun: enabled ? computeNextRun(s) : undefined };
          }),
        }),
      markScheduleRan: (id, summary, at = new Date()) =>
        set({
          schedules: get().schedules.map((s) =>
            s.id === id
              ? {
                  ...s,
                  lastRun: at.toISOString(),
                  lastRunSummary: summary,
                  nextRun: s.enabled ? computeNextRun(s, at) : undefined,
                }
              : s
          ),
        }),
      addBatch: (batch) => set({ batches: [batch, ...get().batches] }),
    }),
    {
      name: "simpli-job-store",
      version: JOB_STORE_VERSION,
      partialize: (s) => ({ schedules: s.schedules, runs: s.runs, batches: s.batches }),
      migrate: (persisted) => migrateJobState(persisted),
    }
  )
);
