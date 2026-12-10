import type {
  Contact,
  ContactCandidate,
  ContactRole,
  ContactSource,
  IcpProfile,
  Lead,
} from "@/types";

/** Job titles the ICP is targeting (selected options of the job-title filter). */
export function icpJobTitles(profile: IcpProfile | undefined): string[] {
  return (profile?.sections ?? [])
    .flatMap((s) => s.filters)
    .filter((f) => f.catalogKey === "job_title" && Array.isArray(f.selected))
    .flatMap((f) => f.selected as string[]);
}

/** ICP title priority for outreach: CEO, COO, Founder, CMO, then everyone else. */
export const ROLE_PRIORITY: ContactRole[] = [
  "CEO",
  "COO",
  "Founder",
  "CMO",
  "VP Marketing",
  "Head of Marketing",
  "Other",
];

export const CONTACT_ROLES: ContactRole[] = [...ROLE_PRIORITY];

export function inferRole(title: string): ContactRole {
  const t = title.toLowerCase();
  if (/\bcoo\b|chief operating/.test(t)) return "COO";
  if (/\bcmo\b|chief marketing/.test(t)) return "CMO";
  if (/\bceo\b|chief executive|managing partner|president/.test(t)) return "CEO";
  if (/founder|owner/.test(t)) return "Founder";
  if (/vp.*marketing|vice president.*marketing|svp brand/.test(t)) return "VP Marketing";
  if (/head of marketing|marketing (director|lead)|director of marketing/.test(t))
    return "Head of Marketing";
  return "Other";
}

export function rolePriority(role: ContactRole): number {
  const i = ROLE_PRIORITY.indexOf(role);
  return i === -1 ? ROLE_PRIORITY.length : i;
}

/** A primary contact must be reachable by email, or be explicitly flagged LinkedIn-only. */
export function isEligiblePrimary(c: ContactCandidate): boolean {
  return Boolean(c.email?.trim()) || Boolean(c.linkedinOnly && c.linkedInUrl);
}

export function rankCandidates(candidates: ContactCandidate[]): ContactCandidate[] {
  return [...candidates].sort((a, b) => {
    const eligible = Number(isEligiblePrimary(b)) - Number(isEligiblePrimary(a));
    if (eligible !== 0) return eligible;
    const role = rolePriority(a.role) - rolePriority(b.role);
    if (role !== 0) return role;
    return b.confidence - a.confidence;
  });
}

/** The suggested contact is only a hint. The human always confirms the primary. */
export function suggestedCandidate(candidates: ContactCandidate[]): ContactCandidate | undefined {
  return rankCandidates(candidates).find(isEligiblePrimary);
}

export function explainCandidate(candidate: ContactCandidate, icpTitles: string[]): string {
  const title = candidate.title.toLowerCase();
  const matched = icpTitles.find((t) => t && title.includes(t.toLowerCase()));
  if (matched) return `Title matches your ICP decision-maker title "${matched}".`;
  const roleMatch = icpTitles.find(
    (t) => t && candidate.role !== "Other" && t.toLowerCase() === candidate.role.toLowerCase()
  );
  if (roleMatch) return `Role matches your ICP decision-maker title "${roleMatch}".`;
  if (candidate.role !== "Other") {
    return `${candidate.role} is a senior decision-maker, ranked ${
      rolePriority(candidate.role) + 1
    } of ${ROLE_PRIORITY.length} in outreach priority.`;
  }
  return "Not a top-priority decision-maker title. Review before choosing.";
}

export function candidateFromLeadContact(
  lead: Lead,
  contact: Contact,
  icpTitles: string[],
  source?: ContactSource
): ContactCandidate {
  const src: ContactSource =
    source ??
    (lead.source.type === "apollo"
      ? "apollo"
      : lead.source.type === "hunter"
        ? "hunter"
        : lead.source.type === "csv_upload"
          ? "csv"
          : "manual");
  const base: ContactCandidate = {
    id: `cc_${contact.id}`,
    leadId: lead.id,
    name: contact.fullName,
    title: contact.jobTitle,
    role: inferRole(contact.jobTitle),
    department: contact.department,
    email: contact.email,
    emailState: contact.email ? "unverified" : "unknown",
    linkedInUrl: contact.linkedInUrl,
    phone: contact.phone,
    source: src,
    confidence: 80,
    linkedinOnly: !contact.email && Boolean(contact.linkedInUrl),
    createdAt: lead.createdAt,
  };
  return { ...base, whyThisPerson: explainCandidate(base, icpTitles) };
}
