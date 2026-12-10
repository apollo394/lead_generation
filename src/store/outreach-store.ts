"use client";

import { create } from "zustand";
import type { EmailDraft, Lead, LeadStatus, OutreachStatus } from "@/types";
import { outreachToLeadStatus, withActivity } from "@/lib/lead-utils";
import { uid } from "@/lib/utils";
import { useLeadStore } from "@/store/lead-store";

/**
 * Outreach actions (step 5). Stateless: the lead aggregate stays in the lead store so
 * drafts and outreach records are never duplicated. Every action is a manual, human-triggered
 * record of something that happened outside the platform. Nothing here sends a message.
 */
interface OutreachStore {
  saveDraft: (id: string, draft: Omit<EmailDraft, "id" | "leadId" | "updatedAt">) => void;
  markOutreachSent: (id: string, notes?: string) => void;
  recordResponse: (id: string, notes: string) => void;
  scheduleFollowUp: (id: string, date: string, notes?: string) => void;
  completeFollowUp: (id: string) => void;
  setOutreachStatus: (id: string, status: OutreachStatus) => void;
}

const update = (id: string, fn: (lead: Lead) => Lead) =>
  useLeadStore.getState().updateLead(id, fn);

const nowIso = () => new Date().toISOString();

export const useOutreachStore = create<OutreachStore>()(() => ({
  saveDraft: (id, draft) =>
    update(id, (lead) => {
      const keepStatus =
        lead.outreachStatus === "not_contacted" || lead.outreachStatus === "draft_ready";
      const status: LeadStatus =
        keepStatus && lead.status === "contact_identified"
          ? "outreach_draft_ready"
          : lead.status;
      return withActivity(
        {
          ...lead,
          status,
          outreachStatus: keepStatus ? "draft_ready" : lead.outreachStatus,
          draft: {
            id: lead.draft?.id || uid("draft"),
            leadId: id,
            ...draft,
            updatedAt: nowIso(),
          },
        },
        lead.draft ? "draft_updated" : "draft_created",
        lead.draft ? "Outreach draft updated" : "Outreach draft created"
      );
    }),
  markOutreachSent: (id, notes) =>
    update(id, (lead) =>
      withActivity(
        {
          ...lead,
          status: "outreach_contacted",
          outreachStatus: "contacted",
          outreach: {
            id: lead.outreach?.id || uid("or"),
            leadId: id,
            status: "contacted",
            channel: "email",
            notes: notes || "Manually marked as sent after copying email.",
            contactedAt: nowIso(),
            createdAt: lead.outreach?.createdAt || nowIso(),
            updatedAt: nowIso(),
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
    update(id, (lead) =>
      withActivity(
        {
          ...lead,
          status: "outreach_responded",
          outreachStatus: "responded",
          outreach: {
            ...(lead.outreach || {
              id: uid("or"),
              leadId: id,
              channel: "email" as const,
              createdAt: nowIso(),
            }),
            status: "responded",
            responseNotes: notes,
            respondedAt: nowIso(),
            updatedAt: nowIso(),
          },
        },
        "response_recorded",
        "Response recorded"
      )
    ),
  scheduleFollowUp: (id, date, notes) =>
    update(id, (lead) =>
      withActivity(
        {
          ...lead,
          status: "outreach_follow_up",
          outreachStatus: "follow_up_required",
          outreach: {
            ...(lead.outreach || {
              id: uid("or"),
              leadId: id,
              channel: "email" as const,
              createdAt: nowIso(),
            }),
            status: "follow_up_required",
            followUpDate: date,
            followUpNotes: notes,
            followUpCompleted: false,
            updatedAt: nowIso(),
          },
        },
        "follow_up_scheduled",
        `Follow-up scheduled for ${date}`
      )
    ),
  completeFollowUp: (id) =>
    update(id, (lead) =>
      withActivity(
        {
          ...lead,
          status: "outreach_contacted",
          outreachStatus: "contacted",
          outreach: lead.outreach
            ? {
                ...lead.outreach,
                followUpCompleted: true,
                status: "contacted",
                updatedAt: nowIso(),
              }
            : lead.outreach,
        },
        "follow_up_completed",
        "Follow-up marked complete"
      )
    ),
  setOutreachStatus: (id, status) =>
    update(id, (lead) =>
      withActivity(
        {
          ...lead,
          status: outreachToLeadStatus[status] ?? "contact_identified",
          outreachStatus: status,
          outreach: lead.outreach
            ? { ...lead.outreach, status, updatedAt: nowIso() }
            : {
                id: uid("or"),
                leadId: id,
                status,
                channel: "email",
                createdAt: nowIso(),
                updatedAt: nowIso(),
              },
        },
        "status_changed",
        `Outreach status set to ${status}`
      )
    ),
}));
