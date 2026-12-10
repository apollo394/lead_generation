import type {
  DashboardKpis,
  IcpFilter,
  IcpFilterKey,
  IcpProfile,
  Lead,
  LeadStatus,
} from "@/types";
import { isInOutreach, isPendingVerification } from "@/lib/lead-utils";

/** Keys matched by exact equality against the lead value. Everything else is a substring match. */
const EXACT_KEYS: IcpFilterKey[] = [
  "industry",
  "location_country",
  "location_state",
  "location_city",
  "company_size",
  "annual_revenue",
  "growth_stage",
  "business_type",
  "department",
  "decision_maker_role",
];

function leadValues(lead: Lead, key: IcpFilterKey): string[] {
  const { company, contact } = lead;
  switch (key) {
    case "industry":
      return [company.industry];
    case "niche":
      return company.niche ? [company.niche] : [];
    case "location_country":
      return [company.location.country];
    case "location_state":
      return company.location.state ? [company.location.state] : [];
    case "location_city":
      return [company.location.city];
    case "company_size":
      return [company.companySize];
    case "annual_revenue":
      return company.annualRevenue ? [company.annualRevenue] : [];
    case "business_type":
      return company.businessType ? [company.businessType] : [];
    case "services_offered":
      return company.servicesOffered;
    case "growth_stage":
      return [company.growthStage];
    case "challenges":
      return company.challenges ?? [];
    case "job_title":
      return [contact.jobTitle];
    case "department":
      return contact.department ? [contact.department] : [];
    case "decision_maker_role":
      return contact.decisionMakerRole ? [contact.decisionMakerRole] : [];
    case "technologies":
      return company.technologies ?? [];
    default:
      return [];
  }
}

function matchesFilter(lead: Lead, filter: IcpFilter): boolean {
  // Custom filters have no counterpart on mock companies, so they never exclude.
  const key = filter.catalogKey;
  if (!key) return true;
  const { company } = lead;
  const sel = filter.selected;

  if (filter.type === "boolean") {
    const want = Boolean(sel);
    switch (key) {
      case "has_website":
        return company.hasWebsite === want;
      case "has_linkedin":
        return company.hasLinkedIn === want;
      case "has_google_business":
        return company.hasGoogleBusiness === want;
      case "has_google_reviews":
        return Boolean(company.googleReviewCount) === want;
      default:
        return true;
    }
  }

  if (filter.type === "range") {
    if (!Array.isArray(sel) || sel.length !== 2) return true;
    const [min, max] = sel as [number, number];
    if (key === "employee_range") {
      const n = company.employeeCount ?? 0;
      return n >= min && n <= max;
    }
    if (key === "location_count_min") {
      return (company.locationCount ?? 0) >= min;
    }
    return true;
  }

  const selected: string[] = Array.isArray(sel)
    ? (sel as string[])
    : typeof sel === "string" && sel.trim()
      ? [sel.trim()]
      : [];
  if (selected.length === 0) return true;

  const values = leadValues(lead, key).map((v) => v.toLowerCase());
  const exact = EXACT_KEYS.includes(key) && filter.type !== "text";
  return selected.some((s) => {
    const needle = s.toLowerCase();
    return exact ? values.includes(needle) : values.some((v) => v.includes(needle));
  });
}

export function flattenIcpFilters(profile: IcpProfile | undefined): IcpFilter[] {
  return profile ? profile.sections.flatMap((s) => s.filters) : [];
}

export function filterLeadsByIcp(leads: Lead[], profile: IcpProfile | undefined): Lead[] {
  const filters = flattenIcpFilters(profile);
  if (filters.length === 0) return leads;
  return leads.filter((lead) => filters.every((filter) => matchesFilter(lead, filter)));
}

export function estimateResultCount(leads: Lead[], profile: IcpProfile | undefined): number {
  return filterLeadsByIcp(leads, profile).length;
}

const CONTACT_STAGE: LeadStatus[] = ["contact_identified"];

export function computeDashboardKpis(leads: Lead[]): DashboardKpis {
  return {
    discovered: leads.length,
    pendingVerification: leads.filter(isPendingVerification).length,
    verified: leads.filter((l) => l.status === "verified").length,
    contactsIdentified: leads.filter(isInOutreach).length,
    readyForOutreach: leads.filter((l) => CONTACT_STAGE.includes(l.status)).length,
  };
}
