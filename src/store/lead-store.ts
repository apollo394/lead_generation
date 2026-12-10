"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Lead } from "@/types";
import { mockLeads, statusFromSeed } from "@/mocks/leads";
import { withActivity } from "@/lib/lead-utils";

export const LEAD_STORE_KEY = "simpli-lead-gen-poc-v2";
export const LEAD_STORE_VERSION = 4;

interface LeadStore {
  leads: Lead[];
  resetLeads: () => void;
  /** Append newly discovered / imported leads. Callers pass leads already in `pending_verification`. */
  addLeads: (leads: Lead[]) => void;
  updateLead: (id: string, updater: (lead: Lead) => Lead) => void;
  sendToVerification: (ids: string[]) => void;
  startReview: (id: string) => void;
  updateChecklist: (id: string, checklistId: string, checked: boolean) => void;
  updateNotes: (id: string, notes: string) => void;
  approveLead: (id: string) => void;
  rejectLead: (id: string, reason: string) => void;
  markNeedsInfo: (id: string) => void;
  updateLeadDetails: (
    id: string,
    details: Partial<{
      companyDescription: string;
      website: string;
      jobTitle: string;
      email: string;
    }>
  ) => void;
  /** Step 4 -> 5: only valid once a primary contact has been confirmed by a human. */
  moveToOutreach: (id: string, contactName: string) => void;
}

/** Best-effort structural check so an incompatible persisted shape falls back to reseeding. */
function isLeadShape(value: unknown): value is Lead {
  if (!value || typeof value !== "object") return false;
  const l = value as Partial<Lead>;
  return Boolean(
    l.id &&
      l.company &&
      l.contact &&
      l.source &&
      l.qualification &&
      l.verification &&
      Array.isArray(l.verification.checklist) &&
      l.intelligence &&
      Array.isArray(l.activities)
  );
}

export function migrateLeadState(persisted: unknown, version = LEAD_STORE_VERSION): { leads: Lead[] } {
  try {
    const raw = (persisted as { leads?: unknown[] } | null)?.leads;
    if (!Array.isArray(raw) || raw.length === 0 || !raw.every(isLeadShape)) {
      return { leads: mockLeads };
    }
    const leads = (raw as Lead[]).map((lead) => ({
      ...lead,
      status: lead.status ?? statusFromSeed(lead.verification.status, lead.outreachStatus),
    }));
    // v4 added demo qualified leads: bring in any seed lead the stored list does not have yet.
    if (version < 4) {
      const have = new Set(leads.map((l) => l.id));
      return { leads: [...leads, ...mockLeads.filter((l) => !have.has(l.id))] };
    }
    return { leads };
  } catch {
    return { leads: mockLeads };
  }
}

export const useLeadStore = create<LeadStore>()(
  persist(
    (set, get) => ({
      leads: mockLeads,
      resetLeads: () => set({ leads: mockLeads }),
      addLeads: (incoming) => set({ leads: [...incoming, ...get().leads] }),
      updateLead: (id, updater) =>
        set({
          leads: get().leads.map((lead) => (lead.id === id ? updater(lead) : lead)),
        }),
      sendToVerification: (ids) =>
        set({
          leads: get().leads.map((lead) => {
            if (!ids.includes(lead.id)) return lead;
            if (lead.status !== "discovered") return lead;
            return withActivity(
              {
                ...lead,
                status: "pending_verification",
                verification: { ...lead.verification, status: "pending_verification" },
              },
              "status_changed",
              "Moved to verification queue"
            );
          }),
        }),
      startReview: (id) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              status: "in_review",
              verification: { ...lead.verification, status: "in_review" },
            },
            "verification_started",
            "Verification started"
          )
        ),
      updateChecklist: (id, checklistId, checked) =>
        get().updateLead(id, (lead) => ({
          ...lead,
          verification: {
            ...lead.verification,
            checklist: lead.verification.checklist.map((item) =>
              item.id === checklistId ? { ...item, checked } : item
            ),
          },
          updatedAt: new Date().toISOString(),
        })),
      updateNotes: (id, notes) =>
        get().updateLead(id, (lead) =>
          withActivity(
            { ...lead, verification: { ...lead.verification, notes } },
            "note_added",
            "Verification notes updated"
          )
        ),
      approveLead: (id) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              status: "verified",
              verification: {
                ...lead.verification,
                status: "verified",
                rejectionReason: undefined,
                reviewedAt: new Date().toISOString(),
                reviewedBy: "Alex Rivera",
              },
            },
            "verified",
            "Lead approved and moved to Qualified Leads"
          )
        ),
      rejectLead: (id, reason) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              status: "rejected",
              verification: {
                ...lead.verification,
                status: "rejected",
                rejectionReason: reason,
                reviewedAt: new Date().toISOString(),
                reviewedBy: "Alex Rivera",
              },
            },
            "rejected",
            `Lead rejected: ${reason}`
          )
        ),
      markNeedsInfo: (id) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              status: "needs_more_information",
              verification: { ...lead.verification, status: "needs_more_information" },
            },
            "status_changed",
            "Marked as needing more information"
          )
        ),
      updateLeadDetails: (id, details) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              company: {
                ...lead.company,
                description: details.companyDescription ?? lead.company.description,
                website: details.website ?? lead.company.website,
                hasWebsite: Boolean(details.website ?? lead.company.website),
              },
              contact: {
                ...lead.contact,
                jobTitle: details.jobTitle ?? lead.contact.jobTitle,
                email: details.email ?? lead.contact.email,
              },
            },
            "details_edited",
            "Lead details edited"
          )
        ),
      moveToOutreach: (id, contactName) =>
        get().updateLead(id, (lead) =>
          lead.status === "verified"
            ? withActivity(
                { ...lead, status: "contact_identified" },
                "moved_to_outreach",
                `Primary contact confirmed (${contactName}); moved to Outreach`
              )
            : lead
        ),
    }),
    {
      name: LEAD_STORE_KEY,
      version: LEAD_STORE_VERSION,
      partialize: (state) => ({ leads: state.leads }),
      migrate: (persisted, version) => migrateLeadState(persisted, version),
    }
  )
);
