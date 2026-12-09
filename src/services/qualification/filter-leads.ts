import type { IcpFilter, Lead } from "@/types";

function matchesFilter(lead: Lead, filter: IcpFilter): boolean {
  const { company, contact } = lead;
  const value = filter.value;

  switch (filter.key) {
    case "industry":
      return Array.isArray(value) ? value.includes(company.industry) : company.industry === value;
    case "niche":
      return Array.isArray(value)
        ? value.some((v) => company.niche?.toLowerCase().includes(String(v).toLowerCase()))
        : Boolean(company.niche?.toLowerCase().includes(String(value).toLowerCase()));
    case "location_country":
      return Array.isArray(value)
        ? value.includes(company.location.country)
        : company.location.country === value;
    case "location_state":
      return Array.isArray(value)
        ? value.includes(company.location.state || "")
        : company.location.state === value;
    case "location_city":
      return Array.isArray(value)
        ? value.includes(company.location.city)
        : company.location.city === value;
    case "company_size":
      return Array.isArray(value)
        ? value.includes(company.companySize)
        : company.companySize === value;
    case "employee_count_min": {
      const min = typeof value === "object" && value && "min" in value ? value.min : Number(value);
      return (company.employeeCount || 0) >= (min || 0);
    }
    case "employee_count_max": {
      const max = typeof value === "object" && value && "max" in value ? value.max : Number(value);
      return (company.employeeCount || 0) <= (max || Infinity);
    }
    case "annual_revenue":
      return Array.isArray(value)
        ? value.includes(company.annualRevenue || "")
        : company.annualRevenue === value;
    case "location_count_min": {
      const min = typeof value === "object" && value && "min" in value ? value.min : Number(value);
      return (company.locationCount || 0) >= (min || 0);
    }
    case "business_type":
      return Array.isArray(value)
        ? value.includes(company.businessType || "")
        : company.businessType === value;
    case "services_offered":
      return Array.isArray(value)
        ? value.some((v) =>
            company.servicesOffered.some((s) => s.toLowerCase().includes(String(v).toLowerCase()))
          )
        : company.servicesOffered.some((s) =>
            s.toLowerCase().includes(String(value).toLowerCase())
          );
    case "growth_stage":
      return Array.isArray(value)
        ? value.includes(company.growthStage)
        : company.growthStage === value;
    case "challenges":
      return Array.isArray(value)
        ? value.some((v) =>
            (company.challenges || []).some((c) =>
              c.toLowerCase().includes(String(v).toLowerCase())
            )
          )
        : (company.challenges || []).some((c) =>
            c.toLowerCase().includes(String(value).toLowerCase())
          );
    case "job_title":
      return Array.isArray(value)
        ? value.some((v) => contact.jobTitle.toLowerCase().includes(String(v).toLowerCase()))
        : contact.jobTitle.toLowerCase().includes(String(value).toLowerCase());
    case "department":
      return Array.isArray(value)
        ? value.includes(contact.department || "")
        : contact.department === value;
    case "decision_maker_role":
      return Array.isArray(value)
        ? value.includes(contact.decisionMakerRole || "")
        : contact.decisionMakerRole === value;
    case "technologies":
      return Array.isArray(value)
        ? value.some((v) =>
            (company.technologies || []).some((t) =>
              t.toLowerCase().includes(String(v).toLowerCase())
            )
          )
        : (company.technologies || []).some((t) =>
            t.toLowerCase().includes(String(value).toLowerCase())
          );
    case "has_website":
      return company.hasWebsite === Boolean(value);
    case "has_linkedin":
      return company.hasLinkedIn === Boolean(value);
    case "has_google_business":
      return company.hasGoogleBusiness === Boolean(value);
    case "has_google_reviews":
      return Boolean(company.googleReviewCount) === Boolean(value);
    case "budget_range":
      return true;
    default:
      return true;
  }
}

export function filterLeadsByIcp(leads: Lead[], filters: IcpFilter[]): Lead[] {
  if (filters.length === 0) return leads;
  return leads.filter((lead) => filters.every((filter) => matchesFilter(lead, filter)));
}

export function estimateResultCount(leads: Lead[], filters: IcpFilter[]): number {
  return filterLeadsByIcp(leads, filters).length;
}

export function computeDashboardKpis(leads: Lead[]) {
  return {
    totalDiscovered: leads.length,
    qualified: leads.filter((l) => l.qualification.score >= 70).length,
    pendingVerification: leads.filter((l) =>
      ["pending_verification", "in_review", "needs_more_information"].includes(
        l.verification.status
      )
    ).length,
    verified: leads.filter((l) => l.verification.status === "verified").length,
    readyForOutreach: leads.filter(
      (l) =>
        l.verification.status === "verified" &&
        ["not_contacted", "draft_ready"].includes(l.outreachStatus)
    ).length,
  };
}
