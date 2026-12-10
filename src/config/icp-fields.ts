import type {
  IcpFilter,
  IcpFilterKey,
  IcpFilterOption,
  IcpFilterSelection,
  IcpFilterType,
} from "@/types";
import { uid } from "@/lib/utils";

export type IcpCategory =
  "company" | "business" | "decision_maker" | "technology";

export const categoryLabels: Record<IcpCategory, string> = {
  company: "Company information",
  business: "Business requirements",
  decision_maker: "Decision-maker information",
  technology: "Technology and online presence",
};

export const categoryOrder: IcpCategory[] = [
  "company",
  "business",
  "decision_maker",
  "technology",
];

export interface IcpCatalogEntry {
  key: IcpFilterKey;
  label: string;
  description: string;
  category: IcpCategory;
  type: IcpFilterType;
  /** Option ids equal the raw lead values they match against. */
  options: IcpFilterOption[];
  defaultSelected: IcpFilterSelection;
}

const opts = (
  values: string[],
  labels: Record<string, string> = {},
): IcpFilterOption[] => values.map((v) => ({ id: v, label: labels[v] ?? v }));

const stageLabels: Record<string, string> = {
  startup: "Startup",
  early_growth: "Early growth",
  scaling: "Scaling",
  established: "Established",
  enterprise: "Enterprise",
};

/** Predefined filters a user can add to any section. */
export const icpCatalog: IcpCatalogEntry[] = [
  {
    key: "industry",
    label: "Industry",
    description: "Primary industry classification",
    category: "company",
    type: "multi-select",
    options: opts([
      "Healthcare",
      "Hospitality",
      "Software / SaaS",
      "Design & Architecture",
      "Education",
      "Clean Technology",
      "Legal Services",
      "Professional Services",
      "Marketing Services",
    ]),
    defaultSelected: [],
  },
  {
    key: "company_size",
    label: "Company size",
    description: "Employee band",
    category: "company",
    type: "multi-select",
    options: opts(["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]),
    defaultSelected: [],
  },
  {
    key: "location_country",
    label: "Country",
    description: "Company country",
    category: "company",
    type: "multi-select",
    options: opts(["United States", "Canada", "United Kingdom", "Australia"]),
    defaultSelected: [],
  },
  {
    key: "employee_range",
    label: "Employee count",
    description: "Approximate headcount range",
    category: "company",
    type: "range",
    options: [],
    defaultSelected: [10, 500],
  },
  {
    key: "annual_revenue",
    label: "Revenue range",
    description: "Estimated annual revenue",
    category: "company",
    type: "multi-select",
    options: opts([
      "$500K–$1M",
      "$1M–$5M",
      "$2M–$5M",
      "$5M–$10M",
      "$10M–$25M",
      "$25M–$50M",
      "$50M–$100M",
    ]),
    defaultSelected: [],
  },
  {
    key: "growth_stage",
    label: "Growth stage",
    description: "Business maturity",
    category: "business",
    type: "multi-select",
    options: opts(
      ["startup", "early_growth", "scaling", "established", "enterprise"],
      stageLabels,
    ),
    defaultSelected: [],
  },
  {
    key: "business_type",
    label: "Business type",
    description: "How the company sells",
    category: "business",
    type: "multi-select",
    options: opts(["B2B Services", "B2C", "B2B2C", "Non-profit"]),
    defaultSelected: [],
  },
  {
    key: "services_offered",
    label: "Services offered",
    description: "Keywords that describe what they sell",
    category: "business",
    type: "tags",
    options: [],
    defaultSelected: [],
  },
  {
    key: "challenges",
    label: "Challenges",
    description: "Pain points that signal a fit",
    category: "business",
    type: "tags",
    options: opts([
      "Brand inconsistency",
      "Low direct bookings",
      "Website refresh",
    ]),
    defaultSelected: [],
  },
  {
    key: "job_title",
    label: "Job title",
    description: "Decision-maker title keywords",
    category: "decision_maker",
    type: "multi-select",
    options: opts([
      "CEO",
      "COO",
      "CMO",
      "Founder",
      "VP Marketing",
      "Head of Marketing",
      "SVP Brand",
      "Marketing",
      "Brand",
    ]),
    defaultSelected: [],
  },
  {
    key: "department",
    label: "Department",
    description: "Contact department",
    category: "decision_maker",
    type: "multi-select",
    options: opts(["Leadership", "Marketing", "Brand", "Sales"]),
    defaultSelected: [],
  },
  {
    key: "has_website",
    label: "Has website",
    description: "Company has a public website",
    category: "technology",
    type: "boolean",
    options: [],
    defaultSelected: true,
  },
  {
    key: "has_linkedin",
    label: "Has LinkedIn page",
    description: "Company has a LinkedIn presence",
    category: "technology",
    type: "boolean",
    options: [],
    defaultSelected: true,
  },
  {
    key: "has_google_business",
    label: "Has Google Business profile",
    description: "Company is listed on Google Business",
    category: "technology",
    type: "boolean",
    options: [],
    defaultSelected: true,
  },
  {
    key: "technologies",
    label: "Tech stack",
    description: "Tools detected on their site or stack",
    category: "technology",
    type: "multi-select",
    options: opts([
      "WordPress",
      "HubSpot",
      "Webflow",
      "Squarespace",
      "Next.js",
      "Klaviyo",
      "Salesforce",
    ]),
    defaultSelected: [],
  },
];

export function getCatalogEntry(
  key: IcpFilterKey,
): IcpCatalogEntry | undefined {
  return icpCatalog.find((e) => e.key === key);
}

/** Build a persisted filter from a catalog entry (optionally preselecting values). */
export function filterFromCatalog(
  entry: IcpCatalogEntry,
  selected?: IcpFilterSelection,
  idOverride?: string,
): IcpFilter {
  return {
    id: idOverride ?? uid("flt"),
    label: entry.label,
    description: entry.description,
    type: entry.type,
    options: entry.options.map((o) => ({ ...o })),
    selected:
      selected ??
      (Array.isArray(entry.defaultSelected)
        ? [...entry.defaultSelected]
        : entry.defaultSelected),
    catalogKey: entry.key,
  };
}

export function pretty(value: string): string {
  return stageLabels[value] ?? value;
}

/** Recommended values offered when a user adds an option; keyed by catalog filter. */
export const icpSuggestions: Partial<Record<IcpFilterKey, string[]>> = {
  industry: [
    "Real Estate",
    "Financial Services",
    "Retail & E-commerce",
    "Manufacturing",
    "Construction",
    "Automotive",
    "Food & Beverage",
    "Travel & Tourism",
    "Non-profit",
    "Telecommunications",
    "Media & Entertainment",
    "Fitness & Wellness",
  ],
  niche: [
    "Boutique agencies",
    "Independent clinics",
    "Craft breweries",
    "Co-working spaces",
    "Private schools",
  ],
  location_country: [
    "Germany",
    "France",
    "Netherlands",
    "Ireland",
    "Singapore",
    "United Arab Emirates",
    "India",
    "New Zealand",
    "Spain",
    "Sweden",
  ],
  location_state: [
    "California",
    "New York",
    "Texas",
    "Florida",
    "Ontario",
    "British Columbia",
    "London",
    "New South Wales",
  ],
  location_city: [
    "San Francisco",
    "New York",
    "Austin",
    "Toronto",
    "Vancouver",
    "London",
    "Sydney",
    "Chicago",
  ],
  annual_revenue: ["Under $500K", "$100M+", "$1M–$2M", "$10M–$50M"],
  business_type: [
    "B2B SaaS",
    "Agency",
    "Marketplace",
    "Franchise",
    "Local services",
    "E-commerce",
  ],
  services_offered: [
    "Branding",
    "Web design",
    "Content marketing",
    "SEO",
    "Social media",
    "Video production",
    "Packaging design",
    "Consulting",
  ],
  challenges: [
    "Low brand awareness",
    "Outdated website",
    "Inconsistent messaging",
    "Low online reviews",
    "Weak social presence",
    "High customer acquisition cost",
    "Poor conversion rate",
  ],
  job_title: [
    "Owner",
    "Managing Director",
    "President",
    "VP Brand",
    "Marketing Director",
    "Creative Director",
    "Chief Marketing Officer",
    "Head of Growth",
    "Brand Manager",
  ],
  department: [
    "Operations",
    "Product",
    "Design",
    "Growth",
    "Communications",
    "Executive",
  ],
  decision_maker_role: ["Budget owner", "Influencer", "Champion", "End user"],
  technologies: [
    "Shopify",
    "WooCommerce",
    "Wix",
    "Google Analytics",
    "Mailchimp",
    "Intercom",
    "Stripe",
    "Zapier",
  ],
};

/**
 * Options offered when adding to a filter: first any built-in options that were removed (restored with
 * their original ids), then recommended extras. Values the filter already has are left out.
 */
export function suggestionsFor(filter: IcpFilter): IcpFilterOption[] {
  const have = new Set(filter.options.map((o) => o.label.toLowerCase()));
  const base =
    (filter.catalogKey
      ? getCatalogEntry(filter.catalogKey)?.options
      : undefined) ?? [];
  const extra = (filter.catalogKey && icpSuggestions[filter.catalogKey]) || [];
  const out: IcpFilterOption[] = [];
  for (const o of base) {
    if (!have.has(o.label.toLowerCase())) out.push({ ...o });
  }
  for (const v of extra) {
    if (
      !have.has(v.toLowerCase()) &&
      !out.some((o) => o.label.toLowerCase() === v.toLowerCase())
    ) {
      out.push({ id: v, label: v, custom: true });
    }
  }
  return out;
}
