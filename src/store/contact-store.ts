"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ContactCandidate, Lead } from "@/types";
import { mockLeads } from "@/mocks/leads";
import { isInOutreach } from "@/lib/lead-utils";
import { uid } from "@/lib/utils";
import { candidateFromLeadContact, isEligiblePrimary } from "@/services/contacts/contact-utils";

export const CONTACT_STORE_VERSION = 1;

interface ContactState {
  candidatesByLead: Record<string, ContactCandidate[]>;
  /** leadId -> candidate id of the human-confirmed primary outreach contact */
  primaryByLead: Record<string, string>;
}

interface ContactStore extends ContactState {
  resetContacts: () => void;
  /** Append candidates for a lead, skipping ones whose name already exists. Never selects a primary. */
  addCandidates: (leadId: string, candidates: ContactCandidate[]) => void;
  addCandidate: (candidate: Omit<ContactCandidate, "id" | "createdAt">) => ContactCandidate;
  updateCandidate: (leadId: string, id: string, patch: Partial<ContactCandidate>) => void;
  removeCandidate: (leadId: string, id: string) => void;
  /** Returns false when the candidate is not eligible (no email and no LinkedIn-only flag). */
  setPrimary: (leadId: string, id: string) => boolean;
  clearPrimary: (leadId: string) => void;
  /** Safety net for leads already in outreach (seed data, migrated storage): guarantee a primary. */
  ensurePrimaryForOutreach: (leads: Lead[], icpTitles: string[]) => void;
}

/** Seed: every lead already in outreach gets its original contact as the confirmed primary. */
function seedState(leads: Lead[]): ContactState {
  const candidatesByLead: Record<string, ContactCandidate[]> = {};
  const primaryByLead: Record<string, string> = {};
  for (const lead of leads) {
    if (!isInOutreach(lead)) continue;
    const c = candidateFromLeadContact(lead, lead.contact, [
      "CMO",
      "CEO",
      "Founder",
      "Marketing",
      "Brand",
    ]);
    candidatesByLead[lead.id] = [c];
    primaryByLead[lead.id] = c.id;
  }
  return { candidatesByLead, primaryByLead };
}

export function migrateContactState(persisted: unknown): ContactState {
  try {
    const s = persisted as Partial<ContactState> | null;
    if (
      s &&
      s.candidatesByLead &&
      typeof s.candidatesByLead === "object" &&
      s.primaryByLead &&
      typeof s.primaryByLead === "object"
    ) {
      return { candidatesByLead: s.candidatesByLead, primaryByLead: s.primaryByLead };
    }
  } catch {
    // fall through to reseed
  }
  return seedState(mockLeads);
}

export const useContactStore = create<ContactStore>()(
  persist(
    (set, get) => ({
      ...seedState(mockLeads),
      resetContacts: () => set(seedState(mockLeads)),
      addCandidates: (leadId, candidates) => {
        const existing = get().candidatesByLead[leadId] ?? [];
        const names = new Set(existing.map((c) => c.name.toLowerCase()));
        const fresh = candidates.filter((c) => !names.has(c.name.toLowerCase()));
        set({
          candidatesByLead: { ...get().candidatesByLead, [leadId]: [...existing, ...fresh] },
        });
      },
      addCandidate: (candidate) => {
        const full: ContactCandidate = {
          ...candidate,
          id: uid("cc"),
          createdAt: new Date().toISOString(),
        };
        const existing = get().candidatesByLead[candidate.leadId] ?? [];
        set({
          candidatesByLead: {
            ...get().candidatesByLead,
            [candidate.leadId]: [...existing, full],
          },
        });
        return full;
      },
      updateCandidate: (leadId, id, patch) => {
        const list = get().candidatesByLead[leadId] ?? [];
        const next = list.map((c) => (c.id === id ? { ...c, ...patch } : c));
        const updated = next.find((c) => c.id === id);
        // If an edit makes the primary ineligible, drop the primary so a human re-confirms.
        const dropPrimary =
          get().primaryByLead[leadId] === id && updated && !isEligiblePrimary(updated);
        const primaryByLead = { ...get().primaryByLead };
        if (dropPrimary) delete primaryByLead[leadId];
        set({ candidatesByLead: { ...get().candidatesByLead, [leadId]: next }, primaryByLead });
      },
      removeCandidate: (leadId, id) => {
        const list = get().candidatesByLead[leadId] ?? [];
        const primaryByLead = { ...get().primaryByLead };
        if (primaryByLead[leadId] === id) delete primaryByLead[leadId];
        set({
          candidatesByLead: { ...get().candidatesByLead, [leadId]: list.filter((c) => c.id !== id) },
          primaryByLead,
        });
      },
      setPrimary: (leadId, id) => {
        const c = (get().candidatesByLead[leadId] ?? []).find((x) => x.id === id);
        if (!c || !isEligiblePrimary(c)) return false;
        set({ primaryByLead: { ...get().primaryByLead, [leadId]: id } });
        return true;
      },
      clearPrimary: (leadId) => {
        const primaryByLead = { ...get().primaryByLead };
        delete primaryByLead[leadId];
        set({ primaryByLead });
      },
      ensurePrimaryForOutreach: (leads, icpTitles) => {
        const { candidatesByLead, primaryByLead } = get();
        const nextCandidates = { ...candidatesByLead };
        const nextPrimary = { ...primaryByLead };
        let changed = false;
        for (const lead of leads) {
          if (!isInOutreach(lead)) continue;
          const list = nextCandidates[lead.id] ?? [];
          const primary = list.find((c) => c.id === nextPrimary[lead.id]);
          if (primary) continue;
          const seeded = candidateFromLeadContact(lead, lead.contact, icpTitles);
          nextCandidates[lead.id] = [...list.filter((c) => c.id !== seeded.id), seeded];
          nextPrimary[lead.id] = seeded.id;
          changed = true;
        }
        if (changed) set({ candidatesByLead: nextCandidates, primaryByLead: nextPrimary });
      },
    }),
    {
      name: "simpli-contact-store",
      version: CONTACT_STORE_VERSION,
      partialize: (s) => ({
        candidatesByLead: s.candidatesByLead,
        primaryByLead: s.primaryByLead,
      }),
      migrate: (persisted) => migrateContactState(persisted),
    }
  )
);
