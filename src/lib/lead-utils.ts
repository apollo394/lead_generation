import type {
  Contact,
  ContactCandidate,
  Lead,
  LeadActivity,
  LeadStatus,
  OutreachStatus,
} from "@/types";
import { uid } from "@/lib/utils";

/** Return a copy of the lead with an activity prepended and `updatedAt` bumped. */
export function withActivity(
  lead: Lead,
  type: LeadActivity["type"],
  description: string
): Lead {
  const now = new Date().toISOString();
  return {
    ...lead,
    updatedAt: now,
    activities: [
      { id: uid("act"), leadId: lead.id, type, description, createdAt: now },
      ...lead.activities,
    ],
  };
}

export const outreachToLeadStatus: Record<OutreachStatus, LeadStatus | null> = {
  not_contacted: null,
  draft_ready: "outreach_draft_ready",
  contacted: "outreach_contacted",
  follow_up_required: "outreach_follow_up",
  responded: "outreach_responded",
  not_interested: "outreach_not_interested",
};

/** Verification-side states: the lead is still before step 4. */
export const PRE_VERIFIED_STATUSES: LeadStatus[] = [
  "discovered",
  "pending_verification",
  "in_review",
  "needs_more_information",
  "rejected",
];

export const OUTREACH_STATUSES: LeadStatus[] = [
  "outreach_draft_ready",
  "outreach_contacted",
  "outreach_follow_up",
  "outreach_responded",
  "outreach_not_interested",
];

export function isPendingVerification(lead: Lead): boolean {
  return (
    lead.status === "pending_verification" ||
    lead.status === "in_review" ||
    lead.status === "needs_more_information"
  );
}

/** Leads shown in step 5: contact identified or any later outreach state. */
export function isInOutreach(lead: Lead): boolean {
  return lead.status === "contact_identified" || OUTREACH_STATUSES.includes(lead.status);
}

/** Leads shown in step 4 (verified, awaiting or holding a primary contact). */
export function isQualified(lead: Lead): boolean {
  return lead.status === "verified";
}

/**
 * Leads listed in step 4: verified leads, plus leads already handed to Outreach whose contact can still be
 * changed (no draft saved and nothing sent yet).
 */
export function isContactStage(lead: Lead): boolean {
  return lead.status === "verified" || lead.status === "contact_identified";
}

/** Outreach items that still need a human action (drives the sidebar badge). */
export function needsOutreachAction(lead: Lead): boolean {
  return (
    lead.status === "contact_identified" ||
    lead.status === "outreach_draft_ready" ||
    (lead.status === "outreach_follow_up" && !lead.outreach?.followUpCompleted)
  );
}

/** Convert a contact candidate into the `Contact` shape the outreach UI already consumes. */
export function candidateToContact(candidate: ContactCandidate): Contact {
  const [first, ...rest] = candidate.name.trim().split(/\s+/);
  return {
    id: candidate.id,
    firstName: first || candidate.name,
    lastName: rest.join(" "),
    fullName: candidate.name,
    email: candidate.email,
    jobTitle: candidate.title,
    department: candidate.department,
    decisionMakerRole: candidate.role,
    linkedInUrl: candidate.linkedInUrl,
    phone: candidate.phone,
  };
}
