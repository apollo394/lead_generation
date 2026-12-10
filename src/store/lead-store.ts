"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  EmailDraft,
  IcpFilter,
  IcpProfile,
  Lead,
  OutreachStatus,
  VerificationStatus,
} from "@/types";
import { mockLeads } from "@/mocks/leads";
import { mockIcpProfiles } from "@/mocks/icp";
import { uid } from "@/lib/utils";

interface LeadStore {
  leads: Lead[];
  icpProfiles: IcpProfile[];
  activeIcpId: string;
  activeFilters: IcpFilter[];
  resetDemoData: () => void;
  setActiveFilters: (filters: IcpFilter[]) => void;
  saveIcpProfile: (profile: Omit<IcpProfile, "id" | "createdAt" | "updatedAt"> & { id?: string }) => void;
  setActiveIcp: (id: string) => void;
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
  saveDraft: (id: string, draft: Omit<EmailDraft, "id" | "leadId" | "updatedAt">) => void;
  markOutreachSent: (id: string, notes?: string) => void;
  recordResponse: (id: string, notes: string) => void;
  scheduleFollowUp: (id: string, date: string, notes?: string) => void;
  completeFollowUp: (id: string) => void;
  setOutreachStatus: (id: string, status: OutreachStatus) => void;
}

function withActivity(
  lead: Lead,
  type: Lead["activities"][number]["type"],
  description: string
): Lead {
  return {
    ...lead,
    updatedAt: new Date().toISOString(),
    activities: [
      {
        id: uid("act"),
        leadId: lead.id,
        type,
        description,
        createdAt: new Date().toISOString(),
      },
      ...lead.activities,
    ],
  };
}

export const useLeadStore = create<LeadStore>()(
  persist(
    (set, get) => ({
      leads: mockLeads,
      icpProfiles: mockIcpProfiles,
      activeIcpId: "icp_default",
      activeFilters: mockIcpProfiles[0].filters,
      resetDemoData: () =>
        set({
          leads: mockLeads,
          icpProfiles: mockIcpProfiles,
          activeIcpId: "icp_default",
          activeFilters: mockIcpProfiles[0].filters,
        }),
      setActiveFilters: (filters) => set({ activeFilters: filters }),
      saveIcpProfile: (profile) => {
        const now = new Date().toISOString();
        const id = profile.id ?? uid("icp");
        const existing = get().icpProfiles.find((p) => p.id === id);
        const next: IcpProfile = {
          id,
          name: profile.name,
          description: profile.description,
          filters: profile.filters,
          createdAt: existing?.createdAt || now,
          updatedAt: now,
        };
        set({
          icpProfiles: existing
            ? get().icpProfiles.map((p) => (p.id === id ? next : p))
            : [...get().icpProfiles, next],
          activeIcpId: id,
          activeFilters: next.filters,
        });
      },
      setActiveIcp: (id) => {
        const profile = get().icpProfiles.find((p) => p.id === id);
        if (!profile) return;
        set({ activeIcpId: id, activeFilters: profile.filters });
      },
      updateLead: (id, updater) =>
        set({
          leads: get().leads.map((lead) => (lead.id === id ? updater(lead) : lead)),
        }),
      sendToVerification: (ids) =>
        set({
          leads: get().leads.map((lead) => {
            if (!ids.includes(lead.id)) return lead;
            if (
              lead.verification.status === "verified" ||
              lead.verification.status === "rejected"
            ) {
              return lead;
            }
            return withActivity(
              {
                ...lead,
                verification: {
                  ...lead.verification,
                  status: "pending_verification" as VerificationStatus,
                },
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
            {
              ...lead,
              verification: { ...lead.verification, notes },
            },
            "note_added",
            "Verification notes updated"
          )
        ),
      approveLead: (id) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              verification: {
                ...lead.verification,
                status: "verified",
                reviewedAt: new Date().toISOString(),
                reviewedBy: "Alex Rivera",
              },
              outreachStatus:
                lead.outreachStatus === "not_contacted" ? "not_contacted" : lead.outreachStatus,
            },
            "verified",
            "Lead approved and ready for outreach"
          )
        ),
      rejectLead: (id, reason) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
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
              verification: {
                ...lead.verification,
                status: "needs_more_information",
              },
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
      saveDraft: (id, draft) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              outreachStatus:
                lead.outreachStatus === "not_contacted" || lead.outreachStatus === "draft_ready"
                  ? "draft_ready"
                  : lead.outreachStatus,
              draft: {
                id: lead.draft?.id || uid("draft"),
                leadId: id,
                ...draft,
                updatedAt: new Date().toISOString(),
              },
            },
            lead.draft ? "draft_updated" : "draft_created",
            lead.draft ? "Outreach draft updated" : "Outreach draft created"
          )
        ),
      markOutreachSent: (id, notes) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              outreachStatus: "contacted",
              outreach: {
                id: lead.outreach?.id || uid("or"),
                leadId: id,
                status: "contacted",
                channel: "email",
                notes: notes || "Manually marked as sent after copying email.",
                contactedAt: new Date().toISOString(),
                createdAt: lead.outreach?.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                followUpDate: lead.outreach?.followUpDate,
                followUpNotes: lead.outreach?.followUpNotes,
                followUpCompleted: lead.outreach?.followUpCompleted,
              },
            },
            "outreach_marked_sent",
            "Outreach marked as sent (manual)"
          )
        ),
      recordResponse: (id, notes) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              outreachStatus: "responded",
              outreach: {
                ...(lead.outreach || {
                  id: uid("or"),
                  leadId: id,
                  channel: "email" as const,
                  createdAt: new Date().toISOString(),
                }),
                status: "responded",
                responseNotes: notes,
                respondedAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            },
            "response_recorded",
            "Response recorded"
          )
        ),
      scheduleFollowUp: (id, date, notes) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              outreachStatus: "follow_up_required",
              outreach: {
                ...(lead.outreach || {
                  id: uid("or"),
                  leadId: id,
                  channel: "email" as const,
                  createdAt: new Date().toISOString(),
                }),
                status: "follow_up_required",
                followUpDate: date,
                followUpNotes: notes,
                followUpCompleted: false,
                updatedAt: new Date().toISOString(),
              },
            },
            "follow_up_scheduled",
            `Follow-up scheduled for ${date}`
          )
        ),
      completeFollowUp: (id) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              outreachStatus: "contacted",
              outreach: lead.outreach
                ? {
                    ...lead.outreach,
                    followUpCompleted: true,
                    status: "contacted",
                    updatedAt: new Date().toISOString(),
                  }
                : lead.outreach,
            },
            "follow_up_completed",
            "Follow-up marked complete"
          )
        ),
      setOutreachStatus: (id, status) =>
        get().updateLead(id, (lead) =>
          withActivity(
            {
              ...lead,
              outreachStatus: status,
              outreach: lead.outreach
                ? { ...lead.outreach, status, updatedAt: new Date().toISOString() }
                : {
                    id: uid("or"),
                    leadId: id,
                    status,
                    channel: "email",
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                  },
            },
            "status_changed",
            `Outreach status set to ${status}`
          )
        ),
    }),
    {
      // Bump key so clients pick up the slim demo dataset instead of old localStorage.
      name: "simpli-lead-gen-poc-v2",
      partialize: (state) => ({
        leads: state.leads,
        icpProfiles: state.icpProfiles,
        activeIcpId: state.activeIcpId,
        activeFilters: state.activeFilters,
      }),
    }
  )
);
