import type {
  CompanySize,
  DiscoveryProvider,
  GrowthStage,
  IcpProfile,
  Lead,
} from "@/types";
import { buildLead, type Seed } from "@/mocks/leads";
import { sourceTypeLabels } from "@/lib/labels";
import { flattenIcpFilters } from "@/services/qualification/filter-leads";

/**
 * Mock discovery service. A real implementation queries Apollo / Hunter / Google Business /
 * PhantomBuster / public directories from a backend worker. The contract stays the same:
 * given an ICP, providers and a cap, return candidate leads that ALWAYS start in
 * `pending_verification`. Nothing here contacts anyone.
 */

export const DISCOVERY_PROVIDERS: { id: DiscoveryProvider; label: string }[] = [
  { id: "apollo", label: sourceTypeLabels.apollo },
  { id: "hunter", label: sourceTypeLabels.hunter },
  { id: "google_business", label: sourceTypeLabels.google_business },
  { id: "phantombuster", label: sourceTypeLabels.phantombuster },
  { id: "public_directory", label: sourceTypeLabels.public_directory },
];

export const providerLabel = (id: DiscoveryProvider) =>
  DISCOVERY_PROVIDERS.find((p) => p.id === id)?.label ?? id;

export interface DiscoveryOptions {
  dedupe?: boolean;
  /** Leads already in the store, used for de-duplication by domain / email. */
  existing?: Lead[];
  onProgress?: (percent: number, label: string) => void;
}

export interface DiscoveryOutcome {
  /** Leads to persist (already `pending_verification`). */
  leads: Lead[];
  found: number;
  duplicates: number;
  added: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PREFIXES = [
  "Northwind",
  "Evergreen",
  "Bluepeak",
  "Summit",
  "Harborview",
  "Lumen",
  "Atlas",
  "Cedarline",
  "Ironwood",
  "Brightside",
  "Riverstone",
  "Meridian",
  "Oakline",
  "Silverline",
  "Pinecrest",
  "Redwood",
  "Skyline",
  "Truenorth",
  "Willowbrook",
  "Granite",
  "Crestview",
  "Foxglove",
  "Kestrel",
  "Marlow",
];

const NOUNS: Record<string, string[]> = {
  Healthcare: ["Health Partners", "Clinics", "Care Group"],
  Hospitality: ["Hospitality", "Hotels", "Stays"],
  "Software / SaaS": ["Software", "Labs", "Cloud"],
  "Design & Architecture": ["Design Studio", "Architects", "Collective"],
  Education: ["Learning", "Academy", "Education"],
  "Clean Technology": ["Energy", "Renewables", "Power"],
  "Legal Services": ["Legal", "Law Partners"],
  "Professional Services": ["Advisors", "Consulting", "Partners"],
  "Marketing Services": ["Media", "Creative", "Studio"],
};

const DEFAULT_INDUSTRIES = Object.keys(NOUNS);
const FIRST = ["Avery", "Jordan", "Priya", "Marcus", "Elena", "Noah", "Maya", "Daniel", "Sofia", "Ethan", "Amara", "Lucas", "Hannah", "Omar", "Chloe", "Ravi"];
const LAST = ["Nguyen", "Patel", "Brooks", "Ellis", "Okafor", "Lindqvist", "Moreno", "Hart", "Khan", "Sullivan", "Reyes", "Whitaker", "Chen", "Bianchi"];

const CITIES: Record<string, [string, string][]> = {
  "United States": [["Austin", "TX"], ["Denver", "CO"], ["Boston", "MA"], ["Seattle", "WA"], ["Atlanta", "GA"]],
  Canada: [["Toronto", "ON"], ["Vancouver", "BC"], ["Calgary", "AB"]],
  "United Kingdom": [["London", "England"], ["Manchester", "England"]],
  Australia: [["Sydney", "NSW"], ["Melbourne", "VIC"]],
};

const SIZE_RANGES: Record<CompanySize, [number, number, string]> = {
  "1-10": [4, 10, "$500K–$1M"],
  "11-50": [12, 49, "$2M–$5M"],
  "51-200": [60, 199, "$10M–$25M"],
  "201-500": [210, 490, "$25M–$50M"],
  "501-1000": [520, 990, "$50M–$100M"],
  "1000+": [1100, 3000, "$100M+"],
};

function sizeForEmployees(n: number): CompanySize {
  if (n <= 10) return "1-10";
  if (n <= 50) return "11-50";
  if (n <= 200) return "51-200";
  if (n <= 500) return "201-500";
  if (n <= 1000) return "501-1000";
  return "1000+";
}

interface IcpHints {
  industries: string[];
  sizes: CompanySize[];
  countries: string[];
  stages: GrowthStage[];
  titles: string[];
  tech: string[];
  employeeRange?: [number, number];
  needsWebsite: boolean;
}

function readHints(icp: IcpProfile | undefined): IcpHints {
  const hints: IcpHints = {
    industries: [],
    sizes: [],
    countries: [],
    stages: [],
    titles: [],
    tech: [],
    needsWebsite: false,
  };
  for (const f of flattenIcpFilters(icp)) {
    const sel = f.selected;
    const list = Array.isArray(sel) && f.type !== "range" ? (sel as string[]) : [];
    switch (f.catalogKey) {
      case "industry":
        hints.industries = list;
        break;
      case "company_size":
        hints.sizes = list as CompanySize[];
        break;
      case "location_country":
        hints.countries = list;
        break;
      case "growth_stage":
        hints.stages = list as GrowthStage[];
        break;
      case "job_title":
        hints.titles = list;
        break;
      case "technologies":
        hints.tech = list;
        break;
      case "employee_range":
        if (Array.isArray(sel) && sel.length === 2) hints.employeeRange = sel as [number, number];
        break;
      case "has_website":
        hints.needsWebsite = Boolean(sel);
        break;
    }
  }
  return hints;
}

const TITLE_MAP: Record<string, string> = {
  Marketing: "Director of Marketing",
  Brand: "Brand Director",
};

export function domainOf(url?: string): string {
  if (!url) return "";
  return url
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0];
}

export function restamp(lead: Lead, iso: string, note: string): Lead {
  return {
    ...lead,
    createdAt: iso,
    updatedAt: iso,
    source: { ...lead.source, discoveredAt: iso },
    company: { ...lead.company, createdAt: iso, updatedAt: iso },
    qualification: { ...lead.qualification, evaluatedAt: iso },
    intelligence: { ...lead.intelligence, generatedAt: iso },
    activities: [
      ...lead.activities.map((a) => ({ ...a, createdAt: iso })),
      {
        id: `${lead.id}_act3`,
        leadId: lead.id,
        type: "status_changed" as const,
        description: note,
        createdAt: iso,
      },
    ].reverse(),
  };
}

function buildCandidate(
  rand: () => number,
  hints: IcpHints,
  provider: DiscoveryProvider,
  usedNames: Set<string>,
  usedDomains: Set<string>,
  counter: number
): Lead {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const industry = pick(hints.industries.length ? hints.industries : DEFAULT_INDUSTRIES);
  const noun = pick(NOUNS[industry] ?? ["Group"]);

  let name = "";
  let slug = "";
  for (let attempt = 0; attempt < 30; attempt++) {
    const base = `${pick(PREFIXES)} ${noun}`;
    name = attempt < 10 ? base : `${base} ${attempt}`;
    slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
    if (!usedNames.has(name.toLowerCase()) && !usedDomains.has(`${slug}.example`)) break;
  }
  usedNames.add(name.toLowerCase());
  usedDomains.add(`${slug}.example`);

  const country = pick(hints.countries.length ? hints.countries : Object.keys(CITIES));
  const [city, state] = pick(CITIES[country] ?? CITIES["United States"]);

  let employees: number;
  let size: CompanySize;
  if (hints.employeeRange) {
    const [lo, hi] = hints.employeeRange;
    employees = Math.max(1, Math.round(lo + rand() * Math.max(0, hi - lo)));
    size = sizeForEmployees(employees);
  } else {
    size = pick(hints.sizes.length ? hints.sizes : (["11-50", "51-200", "201-500"] as CompanySize[]));
    const [lo, hi] = SIZE_RANGES[size];
    employees = Math.round(lo + rand() * (hi - lo));
  }

  const stage = pick(
    hints.stages.length ? hints.stages : (["early_growth", "scaling", "established"] as GrowthStage[])
  );
  const rawTitle = pick(hints.titles.length ? hints.titles : ["CEO", "Founder", "CMO", "Head of Marketing"]);
  const title = TITLE_MAP[rawTitle] ?? rawTitle;
  const first = pick(FIRST);
  const last = pick(LAST);
  const hasEmail = provider === "apollo" || provider === "hunter" ? rand() < 0.9 : rand() < 0.5;
  const website = hints.needsWebsite || rand() < 0.85 ? `https://${slug}.example` : "";
  const score = Math.round(66 + rand() * 28);
  const tech = hints.tech.length ? [pick(hints.tech)] : ["WordPress"];
  const providerName = providerLabel(provider);

  const seed: Seed = {
    company: name,
    description: `${industry} organization based in ${city}, ${country}.`,
    website,
    industry,
    niche: noun,
    city,
    state,
    country,
    size,
    employees,
    revenue: SIZE_RANGES[size][2],
    locations: 1 + Math.floor(rand() * 4),
    services: [noun],
    stage,
    challenges: ["Brand consistency across channels"],
    tech,
    firstName: first,
    lastName: last,
    title,
    department: /marketing|brand/i.test(title) ? "Marketing" : "Leadership",
    role: /founder|ceo|owner/i.test(title) ? "Founder" : "Budget owner",
    email: hasEmail ? `${first}.${last}@${slug}.example`.toLowerCase() : "",
    sourceType: provider,
    sourceName: providerName,
    score,
    verification: "pending_verification",
    outreach: "not_contacted",
    daysAgo: 0,
    overview: `${name} is a ${industry.toLowerCase()} business operating in ${city}. Candidate surfaced by ${providerName} for your ICP.`,
    audience: "Regional customers and B2B partners",
    model: "Services",
    marketingOpp: "Website and brand messaging look dated compared with growth stage.",
    growthSignal: "Recently expanded headcount (illustrative, mock data).",
    social: "Posts occasionally on LinkedIn (illustrative, mock data).",
    buying: "Likely to invest in brand and marketing refresh within 12 months (inferred).",
    starters: ["Brand consistency as the team grows", "Refreshing the website for new service lines"],
  };

  const suffix = `gen_${Date.now().toString(36)}${counter}${Math.floor(rand() * 1e4).toString(36)}`;
  const lead = buildLead(seed, counter, suffix);
  // buildLead fixes the derived status from the seed; discovery output is always pending verification.
  return { ...lead, status: "pending_verification" };
}

export const DiscoveryService = {
  async run(
    icp: IcpProfile | undefined,
    providers: DiscoveryProvider[],
    max: number,
    options: DiscoveryOptions = {}
  ): Promise<DiscoveryOutcome> {
    const { dedupe = true, existing = [], onProgress } = options;
    const provs = providers.length ? providers : DISCOVERY_PROVIDERS.map((p) => p.id);
    const cap = Math.max(1, Math.min(Math.floor(max) || 1, 200));
    const rand = mulberry32(Date.now() ^ (existing.length * 2654435761));
    const hints = readHints(icp);

    const existingDomains = new Set(existing.map((l) => domainOf(l.company.website)).filter(Boolean));
    const existingEmails = new Set(
      existing.map((l) => l.contact.email?.toLowerCase()).filter((e): e is string => Boolean(e))
    );
    const usedNames = new Set(existing.map((l) => l.company.name.toLowerCase()));
    const usedDomains = new Set(existingDomains);

    // Simulated provider round-trips.
    for (let i = 0; i < provs.length; i++) {
      onProgress?.(Math.round(((i + 0.5) / (provs.length + 1)) * 100), `Querying ${providerLabel(provs[i])}…`);
      await sleep(350);
    }
    onProgress?.(90, "Matching results to your ICP…");
    await sleep(300);

    const incoming: Lead[] = [];
    let duplicates = 0;
    for (let i = 0; i < cap; i++) {
      const provider = provs[i % provs.length];
      // ~18% of candidates are companies we already know, so de-duplication has something to do.
      const isKnown = existing.length > 0 && rand() < 0.18;
      if (isKnown) {
        const source = existing[Math.floor(rand() * existing.length)];
        const domain = domainOf(source.company.website);
        const email = source.contact.email?.toLowerCase();
        if (dedupe && ((domain && existingDomains.has(domain)) || (email && existingEmails.has(email)))) {
          duplicates += 1;
          continue;
        }
        if (!dedupe) {
          const clone = buildCandidate(rand, hints, provider, new Set(), new Set(), i);
          incoming.push({
            ...clone,
            company: {
              ...clone.company,
              name: source.company.name,
              website: source.company.website,
            },
          });
          continue;
        }
      }
      incoming.push(buildCandidate(rand, hints, provider, usedNames, usedDomains, i));
    }

    const stamp = new Date().toISOString();
    const leads = incoming.map((lead) =>
      restamp(lead, stamp, "Awaiting human verification (discovery job)")
    );
    onProgress?.(100, "Done");
    return { leads, found: cap, duplicates, added: leads.length };
  },
};
