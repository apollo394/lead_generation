"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { IcpFilter, IcpFilterKey, IcpProfile, IcpSection } from "@/types";
import {
  categoryLabels,
  categoryOrder,
  filterFromCatalog,
  getCatalogEntry,
  type IcpCategory,
} from "@/config/icp-fields";
import { createDefaultIcpProfile, mockIcpProfiles } from "@/mocks/icp";
import { uid } from "@/lib/utils";

const ICP_STORE_KEY = "simpli-icp-store";
const LEGACY_LEAD_KEY = "simpli-lead-gen-poc-v2";
export const ICP_STORE_VERSION = 1;

interface IcpStore {
  profiles: IcpProfile[];
  activeIcpId: string;
  collapsedSectionIds: string[];
  resetIcp: () => void;
  setActiveIcp: (id: string) => void;
  createProfile: (name?: string) => string;
  duplicateProfile: (id: string) => void;
  clearProfile: (id: string) => void;
  renameProfile: (id: string, name: string) => void;
  addSection: (profileId: string, title: string, description?: string) => void;
  updateSection: (
    profileId: string,
    sectionId: string,
    patch: Partial<Pick<IcpSection, "title" | "description">>
  ) => void;
  deleteSection: (profileId: string, sectionId: string) => void;
  toggleSectionCollapsed: (sectionId: string) => void;
  addFilter: (profileId: string, sectionId: string, filter: IcpFilter) => void;
  updateFilter: (
    profileId: string,
    sectionId: string,
    filterId: string,
    patch: Partial<IcpFilter>
  ) => void;
  removeFilter: (profileId: string, sectionId: string, filterId: string) => void;
}

function mapProfile(
  profiles: IcpProfile[],
  id: string,
  fn: (p: IcpProfile) => IcpProfile
): IcpProfile[] {
  return profiles.map((p) => (p.id === id ? fn(p) : p));
}

function cloneProfile(profile: IcpProfile, name: string): IcpProfile {
  return {
    id: uid("icp"),
    name,
    sections: profile.sections.map((s) => ({
      ...s,
      id: uid("sec"),
      filters: s.filters.map((f) => ({
        ...f,
        id: uid("flt"),
        options: f.options.map((o) => ({ ...o })),
        selected: Array.isArray(f.selected) ? [...f.selected] : f.selected,
      })),
    })),
  };
}

/** Old shape: flat `filters` with `key` + `value`. Group into the four default sections. */
interface LegacyFilter {
  id?: string;
  key?: IcpFilterKey;
  label?: string;
  description?: string;
  value?: unknown;
}

function convertLegacyProfile(raw: {
  id?: string;
  name?: string;
  filters?: LegacyFilter[];
}): IcpProfile | null {
  if (!raw || !raw.id || !Array.isArray(raw.filters)) return null;
  const byCategory: Record<IcpCategory, IcpFilter[]> = {
    company: [],
    business: [],
    decision_maker: [],
    technology: [],
  };
  for (const f of raw.filters) {
    const entry = f.key ? getCatalogEntry(f.key) : undefined;
    if (!entry) continue;
    let selected: IcpFilter["selected"] = entry.defaultSelected;
    if (entry.type === "boolean") selected = Boolean(f.value);
    else if (entry.type === "range") {
      const v = f.value as { min?: number; max?: number } | undefined;
      selected = [v?.min ?? 0, v?.max ?? 1000];
    } else if (Array.isArray(f.value)) selected = f.value.map(String);
    else if (typeof f.value === "string") selected = [f.value];
    const filter = filterFromCatalog(entry, selected, f.id);
    // Legacy selections may include values outside the predefined options: keep them as custom options.
    if (Array.isArray(selected)) {
      const known = new Set(filter.options.map((o) => o.id));
      for (const v of selected as string[]) {
        if (!known.has(v)) filter.options.push({ id: v, label: v, custom: true });
      }
    }
    byCategory[entry.category].push({ ...filter, description: f.description ?? filter.description });
  }
  return {
    id: raw.id,
    name: raw.name || "Imported ICP",
    sections: categoryOrder.map((category) => ({
      id: uid("sec"),
      title: categoryLabels[category],
      filters: byCategory[category],
    })),
  };
}

function isProfileShape(p: unknown): p is IcpProfile {
  const profile = p as IcpProfile;
  return Boolean(
    profile &&
      profile.id &&
      Array.isArray(profile.sections) &&
      profile.sections.every((s) => Array.isArray(s.filters))
  );
}

/**
 * On first load the new key is empty. Read the legacy lead-store blob once (if present) so the
 * old flat ICP profiles are migrated into sections instead of being lost.
 */
const icpStorage: StateStorage = {
  getItem: (name) => {
    try {
      const own = localStorage.getItem(name);
      if (own) return own;
      const legacy = localStorage.getItem(LEGACY_LEAD_KEY);
      if (!legacy) return null;
      const parsed = JSON.parse(legacy) as {
        state?: { icpProfiles?: unknown[]; activeIcpId?: string };
      };
      const legacyProfiles = parsed.state?.icpProfiles;
      if (!Array.isArray(legacyProfiles)) return null;
      return JSON.stringify({
        state: { legacyProfiles, activeIcpId: parsed.state?.activeIcpId },
        version: 0,
      });
    } catch {
      return null;
    }
  },
  setItem: (name, value) => localStorage.setItem(name, value),
  removeItem: (name) => localStorage.removeItem(name),
};

const seedState = () => ({
  profiles: mockIcpProfiles,
  activeIcpId: mockIcpProfiles[0].id,
  collapsedSectionIds: [] as string[],
});

export function migrateIcpState(persisted: unknown) {
  try {
    const state = persisted as {
      profiles?: unknown[];
      legacyProfiles?: unknown[];
      activeIcpId?: string;
      collapsedSectionIds?: string[];
    } | null;
    let profiles: IcpProfile[] | null = null;
    if (Array.isArray(state?.profiles) && state.profiles.every(isProfileShape)) {
      profiles = state.profiles as IcpProfile[];
    } else if (Array.isArray(state?.legacyProfiles)) {
      const converted = state.legacyProfiles
        .map((p) => convertLegacyProfile(p as never))
        .filter((p): p is IcpProfile => Boolean(p));
      if (converted.length > 0) profiles = converted;
    }
    if (!profiles || profiles.length === 0) return seedState();
    const activeIcpId = profiles.some((p) => p.id === state?.activeIcpId)
      ? (state?.activeIcpId as string)
      : profiles[0].id;
    return {
      profiles,
      activeIcpId,
      collapsedSectionIds: Array.isArray(state?.collapsedSectionIds)
        ? state.collapsedSectionIds
        : [],
    };
  } catch {
    return seedState();
  }
}

export const useIcpStore = create<IcpStore>()(
  persist(
    (set, get) => ({
      ...seedState(),
      resetIcp: () => set({ ...seedState(), profiles: [createDefaultIcpProfile()] }),
      setActiveIcp: (id) => {
        if (get().profiles.some((p) => p.id === id)) set({ activeIcpId: id });
      },
      createProfile: (name = "New ICP profile") => {
        const profile: IcpProfile = {
          id: uid("icp"),
          name,
          sections: [{ id: uid("sec"), title: "Company information", filters: [] }],
        };
        set({ profiles: [...get().profiles, profile], activeIcpId: profile.id });
        return profile.id;
      },
      duplicateProfile: (id) => {
        const source = get().profiles.find((p) => p.id === id);
        if (!source) return;
        const copy = cloneProfile(source, `${source.name} (copy)`);
        set({ profiles: [...get().profiles, copy], activeIcpId: copy.id });
      },
      clearProfile: (id) =>
        set({
          profiles: mapProfile(get().profiles, id, (p) => ({
            ...p,
            sections: p.sections.map((s) => ({ ...s, filters: [] })),
          })),
        }),
      renameProfile: (id, name) =>
        set({ profiles: mapProfile(get().profiles, id, (p) => ({ ...p, name })) }),
      addSection: (profileId, title, description) =>
        set({
          profiles: mapProfile(get().profiles, profileId, (p) => ({
            ...p,
            sections: [
              ...p.sections,
              { id: uid("sec"), title, description: description || undefined, filters: [] },
            ],
          })),
        }),
      updateSection: (profileId, sectionId, patch) =>
        set({
          profiles: mapProfile(get().profiles, profileId, (p) => ({
            ...p,
            sections: p.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
          })),
        }),
      deleteSection: (profileId, sectionId) =>
        set({
          profiles: mapProfile(get().profiles, profileId, (p) => ({
            ...p,
            sections: p.sections.filter((s) => s.id !== sectionId),
          })),
          collapsedSectionIds: get().collapsedSectionIds.filter((id) => id !== sectionId),
        }),
      toggleSectionCollapsed: (sectionId) => {
        const current = get().collapsedSectionIds;
        set({
          collapsedSectionIds: current.includes(sectionId)
            ? current.filter((id) => id !== sectionId)
            : [...current, sectionId],
        });
      },
      addFilter: (profileId, sectionId, filter) =>
        set({
          profiles: mapProfile(get().profiles, profileId, (p) => ({
            ...p,
            sections: p.sections.map((s) =>
              s.id === sectionId ? { ...s, filters: [...s.filters, filter] } : s
            ),
          })),
        }),
      updateFilter: (profileId, sectionId, filterId, patch) =>
        set({
          profiles: mapProfile(get().profiles, profileId, (p) => ({
            ...p,
            sections: p.sections.map((s) =>
              s.id === sectionId
                ? {
                    ...s,
                    filters: s.filters.map((f) => (f.id === filterId ? { ...f, ...patch } : f)),
                  }
                : s
            ),
          })),
        }),
      removeFilter: (profileId, sectionId, filterId) =>
        set({
          profiles: mapProfile(get().profiles, profileId, (p) => ({
            ...p,
            sections: p.sections.map((s) =>
              s.id === sectionId
                ? { ...s, filters: s.filters.filter((f) => f.id !== filterId) }
                : s
            ),
          })),
        }),
    }),
    {
      name: ICP_STORE_KEY,
      version: ICP_STORE_VERSION,
      storage: createJSONStorage(() => icpStorage),
      partialize: (s) => ({
        profiles: s.profiles,
        activeIcpId: s.activeIcpId,
        collapsedSectionIds: s.collapsedSectionIds,
      }),
      migrate: (persisted) => migrateIcpState(persisted),
    }
  )
);

export function useActiveIcp(): IcpProfile | undefined {
  return useIcpStore((s) => s.profiles.find((p) => p.id === s.activeIcpId) ?? s.profiles[0]);
}
