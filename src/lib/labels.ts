import type {
  LeadSourceType,
  LeadStatus,
  OutreachStatus,
  QualificationLabel,
  VerificationStatus,
} from "@/types";

export const qualificationLabels: Record<
  QualificationLabel,
  { label: string; className: string }
> = {
  high_match: {
    label: "High Match",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  good_match: {
    label: "Good Match",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  needs_review: {
    label: "Needs Review",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  low_match: {
    label: "Low Match",
    className: "bg-zinc-100 text-zinc-600 border-zinc-200",
  },
};

export const verificationLabels: Record<
  VerificationStatus,
  { label: string; className: string }
> = {
  pending_verification: {
    label: "Pending Verification",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  in_review: {
    label: "Manual Verification",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  verified: {
    label: "Verified",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  rejected: {
    label: "Rejected",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  needs_more_information: {
    label: "Needs More Info",
    className: "bg-violet-50 text-violet-700 border-violet-200",
  },
};

export const outreachLabels: Record<
  OutreachStatus,
  { label: string; className: string }
> = {
  not_contacted: {
    label: "Not Contacted",
    className: "bg-zinc-100 text-zinc-600 border-zinc-200",
  },
  draft_ready: {
    label: "Draft Ready",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  contacted: {
    label: "Contacted",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  follow_up_required: {
    label: "Follow-up Required",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  responded: {
    label: "Responded",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  not_interested: {
    label: "Not Interested",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export const leadStatusLabels: Record<LeadStatus, { label: string; className: string }> = {
  discovered: { label: "Discovered", className: "bg-zinc-100 text-zinc-600 border-zinc-200" },
  pending_verification: {
    label: "Pending Verification",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  in_review: { label: "Manual Verification", className: "bg-sky-50 text-sky-700 border-sky-200" },
  needs_more_information: {
    label: "Needs More Info",
    className: "bg-violet-50 text-violet-700 border-violet-200",
  },
  rejected: { label: "Rejected", className: "bg-rose-50 text-rose-700 border-rose-200" },
  verified: { label: "Verified", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  contact_identified: {
    label: "Contact Identified",
    className: "bg-teal-50 text-teal-700 border-teal-200",
  },
  outreach_draft_ready: { label: "Draft Ready", className: "bg-sky-50 text-sky-700 border-sky-200" },
  outreach_contacted: {
    label: "Contacted",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  outreach_follow_up: {
    label: "Follow-up Required",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  outreach_responded: {
    label: "Responded",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  outreach_not_interested: {
    label: "Not Interested",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export const sourceTypeLabels: Record<LeadSourceType, string> = {
  phantombuster: "PhantomBuster",
  apollo: "Apollo",
  google_business: "Google Business",
  hunter: "Hunter",
  public_directory: "Public Directory",
  manual: "Manual",
  csv_upload: "CSV Upload",
  other: "Other",
};

export const rejectionReasons = [
  "Company does not match ICP",
  "Contact is not a decision maker",
  "Duplicate / already in pipeline",
  "Invalid or unreachable contact",
  "Out of geographic focus",
  "Budget or company size mismatch",
  "Other",
] as const;
