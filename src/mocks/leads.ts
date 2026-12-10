import type {
  CompanySize,
  GrowthStage,
  Lead,
  LeadSourceType,
  LeadStatus,
  OutreachStatus,
  QualificationLabel,
  VerificationChecklistItem,
  VerificationStatus,
} from "@/types";

const ORG_ID = "org_simpli_creative";

const defaultChecklist = (): VerificationChecklistItem[] => [
  { id: "company_exists", label: "Company exists", checked: false, required: true },
  { id: "website_accessible", label: "Website is accessible", checked: false },
  { id: "industry_match", label: "Company matches selected industry", checked: false, required: true },
  { id: "location_correct", label: "Location is correct", checked: false },
  { id: "contact_relevant", label: "Contact person is relevant", checked: false, required: true },
  { id: "title_accurate", label: "Job title is accurate", checked: false },
  { id: "linkedin_available", label: "LinkedIn profile is available", checked: false },
  { id: "requirements_match", label: "Business requirements match ICP", checked: false },
  { id: "research_reviewed", label: "Research information has been reviewed", checked: false, required: true },
];

export type Seed = {
  company: string;
  description: string;
  website: string;
  industry: string;
  niche: string;
  city: string;
  state: string;
  country: string;
  size: CompanySize;
  employees: number;
  revenue: string;
  locations: number;
  services: string[];
  stage: GrowthStage;
  challenges: string[];
  tech: string[];
  firstName: string;
  lastName: string;
  title: string;
  department: string;
  role: string;
  email: string;
  sourceType: LeadSourceType;
  sourceName: string;
  score: number;
  verification: VerificationStatus;
  outreach: OutreachStatus;
  daysAgo: number;
  googleReviews?: number;
  googleRating?: number;
  overview: string;
  audience: string;
  model: string;
  marketingOpp: string;
  growthSignal: string;
  social: string;
  buying: string;
  starters: string[];
  evidenceUrl?: string;
};

export function statusFromSeed(
  verification: VerificationStatus,
  outreach: OutreachStatus
): LeadStatus {
  if (verification !== "verified") return verification;
  const map: Record<OutreachStatus, LeadStatus> = {
    not_contacted: "verified",
    draft_ready: "outreach_draft_ready",
    contacted: "outreach_contacted",
    follow_up_required: "outreach_follow_up",
    responded: "outreach_responded",
    not_interested: "outreach_not_interested",
  };
  return map[outreach];
}

function labelFromScore(score: number): QualificationLabel {
  if (score >= 85) return "high_match";
  if (score >= 70) return "good_match";
  if (score >= 55) return "needs_review";
  return "low_match";
}

/** Fixed POC reference instant — avoids unstable `new Date()` during prerender. */
const POC_NOW_MS = Date.UTC(2026, 2, 9, 12, 0, 0);

function daysAgoIso(days: number) {
  return new Date(POC_NOW_MS - days * 24 * 60 * 60 * 1000).toISOString();
}

export function buildLead(seed: Seed, index: number, idSuffix?: string): Lead {
  const suffix = idSuffix ?? String(index + 1).padStart(3, "0");
  const id = `lead_${suffix}`;
  const companyId = `co_${suffix}`;
  const contactId = `ct_${suffix}`;
  const fullName = `${seed.firstName} ${seed.lastName}`;
  const discoveredAt = daysAgoIso(seed.daysAgo);
  const updatedAt = daysAgoIso(Math.max(0, seed.daysAgo - 2));
  const label = labelFromScore(seed.score);
  const hasWebsite = Boolean(seed.website);
  const linkedInCompany = `https://www.linkedin.com/company/${seed.company.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  const linkedInPerson = `https://www.linkedin.com/in/${seed.firstName.toLowerCase()}-${seed.lastName.toLowerCase()}`;
  const checklist = defaultChecklist().map((item) => ({
    ...item,
    checked:
      seed.verification === "verified" ||
      (seed.verification === "in_review" &&
        ["company_exists", "website_accessible", "industry_match"].includes(item.id)),
  }));

  const matchingCriteria = [
    {
      key: "industry",
      label: "Industry fit",
      matched: seed.score >= 60,
      weight: 25,
      detail: seed.industry,
    },
    {
      key: "size",
      label: "Company size",
      matched: seed.score >= 55,
      weight: 15,
      detail: seed.size,
    },
    {
      key: "location",
      label: "Location",
      matched: ["United States", "Canada", "United Kingdom", "Australia"].includes(seed.country),
      weight: 10,
      detail: `${seed.city}, ${seed.country}`,
    },
    {
      key: "decision_maker",
      label: "Decision-maker role",
      matched: /founder|ceo|cmo|marketing|owner|director|vp/i.test(seed.title),
      weight: 20,
      detail: seed.title,
    },
    {
      key: "digital_presence",
      label: "Digital presence signals",
      matched: hasWebsite,
      weight: 15,
      detail: hasWebsite ? "Website available" : "No website found",
    },
    {
      key: "growth",
      label: "Growth stage",
      matched: ["early_growth", "scaling", "established"].includes(seed.stage),
      weight: 15,
      detail: seed.stage.replace("_", " "),
    },
  ];

  const matched = matchingCriteria.filter((c) => c.matched);
  const missing: string[] = [];
  if (!seed.email) missing.push("Email address");
  if (!seed.googleReviews) missing.push("Google review activity");
  if (seed.score < 70) missing.push("Confirmed budget range");

  const evidence = [
    {
      id: `${id}_ev1`,
      title: "Company website overview",
      context: seed.overview.slice(0, 140),
      sourceName: "Company Website",
      sourceUrl: seed.website || undefined,
      date: discoveredAt.slice(0, 10),
      kind: "observed" as const,
    },
    {
      id: `${id}_ev2`,
      title: "Public growth / activity signal",
      context: seed.growthSignal,
      sourceName: "Public announcement (illustrative)",
      sourceUrl: seed.evidenceUrl || linkedInCompany,
      date: daysAgoIso(seed.daysAgo - 5).slice(0, 10),
      kind: "illustrative" as const,
    },
    {
      id: `${id}_ev3`,
      title: "Digital presence observation",
      context: seed.marketingOpp,
      sourceName: seed.googleReviews ? "Google Business Profile" : "Website review",
      sourceUrl: seed.googleReviews
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(seed.company)}`
        : seed.website,
      kind: "inferred" as const,
    },
  ];

  const insights = [
    {
      id: `${id}_in1`,
      category: "business_overview" as const,
      title: "What they do",
      summary: seed.overview,
      kind: "observed" as const,
      evidenceIds: [`${id}_ev1`],
    },
    {
      id: `${id}_in2`,
      category: "marketing_opportunity" as const,
      title: "Marketing / digital opportunity",
      summary: seed.marketingOpp,
      kind: "inferred" as const,
      evidenceIds: [`${id}_ev3`],
    },
    {
      id: `${id}_in3`,
      category: "growth_signal" as const,
      title: "Growth signal",
      summary: seed.growthSignal,
      kind: "illustrative" as const,
      evidenceIds: [`${id}_ev2`],
    },
    {
      id: `${id}_in4`,
      category: "social_activity" as const,
      title: "Public activity",
      summary: seed.social,
      kind: "illustrative" as const,
      evidenceIds: [`${id}_ev2`],
    },
    {
      id: `${id}_in5`,
      category: "buying_signal" as const,
      title: "Potential buying signal",
      summary: seed.buying,
      kind: "inferred" as const,
      evidenceIds: [`${id}_ev2`, `${id}_ev3`],
    },
    {
      id: `${id}_in6`,
      category: "conversation_starter" as const,
      title: "Conversation starters",
      summary: seed.starters.join(" · "),
      kind: "inferred" as const,
      evidenceIds: [`${id}_ev1`, `${id}_ev2`],
    },
  ];

  const verificationNotes =
    seed.verification === "rejected"
      ? "Rejected during review — does not meet current ICP priorities."
      : seed.verification === "verified"
        ? "Company and contact verified. Ready for personalized outreach."
        : seed.verification === "in_review"
          ? "Partial review complete. Confirming decision-maker fit."
          : "";

  return {
    id,
    organizationId: ORG_ID,
    company: {
      id: companyId,
      name: seed.company,
      description: seed.description,
      website: seed.website || undefined,
      industry: seed.industry,
      niche: seed.niche,
      location: { city: seed.city, state: seed.state, country: seed.country },
      companySize: seed.size,
      employeeCount: seed.employees,
      annualRevenue: seed.revenue,
      locationCount: seed.locations,
      businessType: "B2B Services",
      servicesOffered: seed.services,
      growthStage: seed.stage,
      challenges: seed.challenges,
      technologies: seed.tech,
      hasWebsite,
      hasLinkedIn: true,
      hasGoogleBusiness: Boolean(seed.googleReviews),
      googleBusinessUrl: seed.googleReviews
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(seed.company + " " + seed.city)}`
        : undefined,
      linkedInUrl: linkedInCompany,
      googleReviewCount: seed.googleReviews,
      googleReviewRating: seed.googleRating,
      websitePages: seed.website
        ? [
            { label: "Home", url: seed.website },
            { label: "About", url: `${seed.website.replace(/\/$/, "")}/about` },
            { label: "Services", url: `${seed.website.replace(/\/$/, "")}/services` },
          ]
        : [],
      organizationId: ORG_ID,
      createdAt: discoveredAt,
      updatedAt,
    },
    contact: {
      id: contactId,
      firstName: seed.firstName,
      lastName: seed.lastName,
      fullName,
      email: seed.email || undefined,
      jobTitle: seed.title,
      department: seed.department,
      decisionMakerRole: seed.role,
      linkedInUrl: linkedInPerson,
    },
    source: {
      id: `src_${seed.sourceType}_${index}`,
      name: seed.sourceName,
      type: seed.sourceType,
      referenceUrl:
        seed.sourceType === "google_business"
          ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(seed.company)}`
          : linkedInCompany,
      discoveredAt,
    },
    qualification: {
      score: seed.score,
      label,
      matchingCriteria,
      missingInformation: missing,
      qualificationReasons: matched.map((m) => `${m.label}: ${m.detail}`),
      lowRelevanceReasons:
        seed.score < 70
          ? matchingCriteria.filter((c) => !c.matched).map((c) => `Weak on ${c.label.toLowerCase()}`)
          : [],
      evaluatedAt: updatedAt,
    },
    verification: {
      status: seed.verification,
      checklist,
      notes: verificationNotes,
      rejectionReason:
        seed.verification === "rejected" ? "Company does not match ICP" : undefined,
      reviewedAt:
        seed.verification === "verified" || seed.verification === "rejected"
          ? updatedAt
          : undefined,
      reviewedBy:
        seed.verification === "verified" || seed.verification === "rejected"
          ? "Alex Rivera"
          : undefined,
    },
    intelligence: {
      leadId: id,
      overview: seed.overview,
      targetAudience: seed.audience,
      businessModel: seed.model,
      insights,
      evidence,
      conversationStarters: seed.starters,
      generatedAt: updatedAt,
      isMock: true,
    },
    status: statusFromSeed(seed.verification, seed.outreach),
    outreachStatus: seed.outreach,
    draft:
      seed.outreach === "draft_ready" ||
      seed.outreach === "contacted" ||
      seed.outreach === "follow_up_required" ||
      seed.outreach === "responded"
        ? {
            id: `draft_${id}`,
            leadId: id,
            recipient: seed.email || fullName,
            subject: `Quick thought on ${seed.company}'s digital presence`,
            body: `Hi ${seed.firstName},\n\nI've been looking at ${seed.company} and noticed ${seed.marketingOpp.toLowerCase()}\n\nAt SimpliCreative, we help ${seed.industry.toLowerCase()} businesses tighten brand and marketing systems as they grow.\n\nWould you be open to a short conversation next week?\n\nBest,\nAlex Rivera`,
            openingLine: `I've been looking at ${seed.company} and noticed an opportunity around digital presence.`,
            valueProposition:
              "Clearer positioning and campaign systems without adding internal headcount.",
            callToAction: "Would you be open to a short conversation next week?",
            templateId: "tpl_growth_gap",
            updatedAt,
          }
        : undefined,
    outreach:
      seed.outreach !== "not_contacted"
        ? {
            id: `or_${id}`,
            leadId: id,
            status: seed.outreach,
            channel: "email",
            notes:
              seed.outreach === "contacted" || seed.outreach === "follow_up_required"
                ? "Manually sent personalized intro email."
                : undefined,
            contactedAt:
              seed.outreach === "contacted" ||
              seed.outreach === "follow_up_required" ||
              seed.outreach === "responded" ||
              seed.outreach === "not_interested"
                ? daysAgoIso(3)
                : undefined,
            responseNotes:
              seed.outreach === "responded" ? "Interested in a discovery call next week." : undefined,
            respondedAt: seed.outreach === "responded" ? daysAgoIso(1) : undefined,
            followUpDate:
              seed.outreach === "follow_up_required" ? daysAgoIso(-3) : undefined,
            followUpNotes:
              seed.outreach === "follow_up_required" ? "Send case study on multi-location branding." : undefined,
            followUpCompleted: false,
            createdAt: updatedAt,
            updatedAt,
          }
        : undefined,
    activities: [
      {
        id: `${id}_act1`,
        leadId: id,
        type: "discovered",
        description: `Discovered via ${seed.sourceName}`,
        createdAt: discoveredAt,
      },
      {
        id: `${id}_act2`,
        leadId: id,
        type: "qualified",
        description: `Qualification score ${seed.score} (${label.replace("_", " ")})`,
        createdAt: updatedAt,
      },
    ],
    tags: [seed.industry, seed.stage],
    createdAt: discoveredAt,
    updatedAt,
  };
}


/** Compact seed factory for verified, not-yet-contacted leads (they populate Qualified Leads). */
function verifiedSeed(
  core: Pick<
    Seed,
    | "company" | "website" | "industry" | "niche" | "city" | "state" | "country" | "size"
    | "employees" | "revenue" | "firstName" | "lastName" | "title" | "email"
    | "sourceType" | "sourceName" | "score" | "daysAgo" | "overview" | "services" | "challenges"
  > &
    Partial<Seed>
): Seed {
  return {
    description: core.overview,
    locations: 3,
    stage: "scaling",
    tech: ["WordPress", "HubSpot", "Google Analytics"],
    department: "Marketing",
    role: "Budget owner",
    verification: "verified",
    outreach: "not_contacted",
    audience: "Growth-minded buyers in the company's core market",
    model: "Services and recurring revenue",
    marketingOpp: "Website messaging and campaign creative do not reflect the scale of the business.",
    growthSignal: "Recent hiring and a new location or product line announced.",
    social: "Active on LinkedIn with regular company updates.",
    buying: "Growth phase creates timing for sharper brand and demand creative.",
    starters: [
      "Reference the recent growth announcement",
      "Ask how they present their story to new customers",
    ],
    ...core,
  };
}

const seeds: Seed[] = [
  // Prioritized demo set — high-signal examples only (1–2 per status/source/score band)
  {
    company: "Coral Bay Hospitality Group",
    description: "Operator of boutique hotels and experiential stays.",
    website: "https://coralbayhospitality.example",
    industry: "Hospitality",
    niche: "Boutique hotels",
    city: "San Diego",
    state: "CA",
    country: "United States",
    size: "201-500",
    employees: 410,
    revenue: "$50M–$100M",
    locations: 6,
    services: ["Boutique hotels", "Experiential stays", "Events"],
    stage: "scaling",
    challenges: ["Property brand inconsistency", "Direct booking share low"],
    tech: ["Custom CMS", "Klaviyo"],
    firstName: "Diana",
    lastName: "Cruz",
    title: "SVP Brand",
    department: "Brand",
    role: "Budget owner",
    email: "diana.cruz@coralbayhospitality.example",
    sourceType: "hunter",
    sourceName: "Hunter",
    score: 92,
    verification: "pending_verification",
    outreach: "not_contacted",
    daysAgo: 1,
    googleReviews: 890,
    googleRating: 4.6,
    overview: "Hospitality group operating six boutique properties along the West Coast.",
    audience: "Leisure travelers seeking design-led stays",
    model: "Hotel operations + experiential packages",
    marketingOpp: "Each property brand feels siloed; direct booking funnels lack cohesive creative.",
    growthSignal: "Acquiring a seventh property in Santa Barbara.",
    social: "Property mood films and guest story features.",
    buying: "Portfolio expansion is a high-intent moment for brand architecture and demand creative.",
    starters: [
      "Ask about Santa Barbara acquisition brand plans",
      "Discuss direct booking creative systems across properties",
    ],
  },
  {
    company: "Northline Dental Group",
    description: "Multi-location dental practice group focused on family and cosmetic care.",
    website: "https://northlinedental.example",
    industry: "Healthcare",
    niche: "Dental practices",
    city: "Austin",
    state: "TX",
    country: "United States",
    size: "51-200",
    employees: 120,
    revenue: "$10M–$25M",
    locations: 8,
    services: ["General dentistry", "Cosmetic dentistry", "Orthodontics"],
    stage: "scaling",
    challenges: ["Inconsistent branding across locations", "Low review response rate"],
    tech: ["Dentrix", "WordPress"],
    firstName: "Maya",
    lastName: "Chen",
    title: "VP of Marketing",
    department: "Marketing",
    role: "Budget owner",
    email: "maya.chen@northlinedental.example",
    sourceType: "google_business",
    sourceName: "Google Business Profiles",
    score: 91,
    verification: "pending_verification",
    outreach: "not_contacted",
    daysAgo: 2,
    googleReviews: 186,
    googleRating: 4.2,
    overview: "Regional dental group operating eight clinics with a mix of family and cosmetic services.",
    audience: "Local families and elective cosmetic patients",
    model: "Multi-location healthcare services",
    marketingOpp: "Location pages appear uneven; several clinics have unanswered Google reviews from the past 60 days.",
    growthSignal: "Recently opened a new clinic in Round Rock and posted hiring roles for hygienists.",
    social: "LinkedIn post celebrating the Round Rock opening and community partnership event.",
    buying: "Growing location count with fragmented digital presence suggests need for centralized brand and local SEO support.",
    starters: [
      "Ask how they plan to keep brand consistency across new clinics",
      "Reference unanswered reviews at two Austin locations",
    ],
  },
  {
    company: "Bluefield PropTech",
    description: "SaaS platform for mid-size property managers to automate resident communications.",
    website: "https://bluefieldproptech.example",
    industry: "Software / SaaS",
    niche: "PropTech",
    city: "Toronto",
    state: "ON",
    country: "Canada",
    size: "51-200",
    employees: 65,
    revenue: "$5M–$10M",
    locations: 1,
    services: ["Resident messaging", "Maintenance workflows", "Analytics"],
    stage: "scaling",
    challenges: ["Category education", "Competitive lookalike branding"],
    tech: ["Next.js", "Segment", "HubSpot"],
    firstName: "Sophie",
    lastName: "Martin",
    title: "Head of Marketing",
    department: "Marketing",
    role: "Budget owner",
    email: "sophie.martin@bluefieldproptech.example",
    sourceType: "phantombuster",
    sourceName: "PhantomBuster / LinkedIn workflow",
    score: 90,
    verification: "verified",
    outreach: "responded",
    daysAgo: 8,
    overview: "PropTech SaaS helping property managers reduce ticket friction and improve retention.",
    audience: "Property management companies with 1k–20k units",
    model: "SaaS subscription",
    marketingOpp: "Homepage messaging overlaps with larger competitors; differentiation is buried.",
    growthSignal: "Closed Series A and hiring AE / content roles.",
    social: "Founder AMA about resident experience trends.",
    buying: "Post-funding go-to-market push often needs sharper brand and demand systems.",
    starters: [
      "Reference Series A and ask about positioning priorities",
      "Discuss competitive differentiation in PropTech messaging",
    ],
  },
  {
    company: "Aether Fintech Solutions",
    description: "Embedded payments platform for vertical SaaS companies.",
    website: "https://aetherfintech.example",
    industry: "Software / SaaS",
    niche: "Embedded finance",
    city: "New York",
    state: "NY",
    country: "United States",
    size: "51-200",
    employees: 140,
    revenue: "$25M–$50M",
    locations: 2,
    services: ["Payments APIs", "Compliance tooling", "Merchant onboarding"],
    stage: "scaling",
    challenges: ["Complex product education", "Category noise"],
    tech: ["Next.js", "Segment", "Intercom"],
    firstName: "Victor",
    lastName: "Almeida",
    title: "VP Marketing",
    department: "Marketing",
    role: "Budget owner",
    email: "victor.almeida@aetherfintech.example",
    sourceType: "apollo",
    sourceName: "Apollo",
    score: 89,
    verification: "verified",
    outreach: "not_contacted",
    daysAgo: 6,
    overview: "Embedded finance platform helping vertical SaaS companies monetize payments.",
    audience: "SaaS product and partnership leaders",
    model: "SaaS + payment revenue share",
    marketingOpp: "Docs-first site; marketing site storytelling underplays partner outcomes.",
    growthSignal: "Announced strategic partnership with a major vertical SaaS player.",
    social: "Partnership announcement thread with customer quote.",
    buying: "Partnership momentum creates timing for sharper narrative and ABM creative.",
    starters: [
      "Reference the strategic partnership announcement",
      "Ask how they tell outcome stories to partnership buyers",
    ],
  },
  {
    company: "Harbor & Pine Interiors",
    description: "Boutique commercial interior design studio for hospitality and retail brands.",
    website: "https://harborpine.example",
    industry: "Design & Architecture",
    niche: "Commercial interiors",
    city: "Portland",
    state: "OR",
    country: "United States",
    size: "11-50",
    employees: 28,
    revenue: "$2M–$5M",
    locations: 1,
    services: ["Interior design", "Brand environments", "FF&E"],
    stage: "early_growth",
    challenges: ["Outdated portfolio site", "Limited inbound marketing"],
    tech: ["Squarespace", "Asana"],
    firstName: "Jordan",
    lastName: "Ellis",
    title: "Founder & Creative Director",
    department: "Leadership",
    role: "Founder",
    email: "jordan@harborpine.example",
    sourceType: "apollo",
    sourceName: "Apollo",
    score: 88,
    verification: "in_review",
    outreach: "not_contacted",
    daysAgo: 4,
    overview: "Design studio specializing in hospitality and experiential retail interiors.",
    audience: "Boutique hotels, cafes, and lifestyle retail brands",
    model: "Project-based creative services",
    marketingOpp: "Portfolio website looks dated relative to their project quality; case studies are thin.",
    growthSignal: "Announced two new hospitality retainers in the last quarter.",
    social: "Instagram-linked LinkedIn carousel showing a recently completed cafe renovation.",
    buying: "Strong craft, weak web storytelling — classic brand/website upgrade opportunity.",
    starters: [
      "Compliment a recent hospitality project and ask about their pipeline",
      "Discuss how portfolio storytelling affects RFP win rates",
    ],
  },
  {
    company: "Cascade Renewable Labs",
    description: "Clean-tech consultancy helping mid-market manufacturers reduce energy waste.",
    website: "https://cascaderenewable.example",
    industry: "Clean Technology",
    niche: "Energy efficiency consulting",
    city: "Seattle",
    state: "WA",
    country: "United States",
    size: "51-200",
    employees: 75,
    revenue: "$10M–$25M",
    locations: 2,
    services: ["Energy audits", "Retrofit planning", "Sustainability reporting"],
    stage: "scaling",
    challenges: ["Complex offer explanation", "Long sales cycles"],
    tech: ["Webflow", "Salesforce"],
    firstName: "Daniel",
    lastName: "Okoye",
    title: "CMO",
    department: "Marketing",
    role: "Budget owner",
    email: "daniel.okoye@cascaderenewable.example",
    sourceType: "apollo",
    sourceName: "Apollo",
    score: 86,
    verification: "verified",
    outreach: "contacted",
    daysAgo: 12,
    overview: "Consultants translating sustainability mandates into manufacturer retrofit programs.",
    audience: "Operations leaders at mid-market manufacturers",
    model: "Consulting + implementation partnership fees",
    marketingOpp: "Website is technically polished but messaging is dense and jargon-heavy for first-time buyers.",
    growthSignal: "Published a manufacturing decarbonization report and opened a Denver satellite office.",
    social: "LinkedIn thread summarizing findings from their latest industry report.",
    buying: "New office + thought leadership suggests investment in demand generation and clearer positioning.",
    starters: [
      "Reference their decarbonization report",
      "Ask how they educate first-time buyers through the funnel",
    ],
  },
  {
    company: "Brightpath Tutoring",
    description: "K-12 tutoring company offering in-person and online academic support.",
    website: "https://brightpathtutoring.example",
    industry: "Education",
    niche: "Tutoring services",
    city: "Chicago",
    state: "IL",
    country: "United States",
    size: "11-50",
    employees: 45,
    revenue: "$1M–$5M",
    locations: 3,
    services: ["Math tutoring", "SAT prep", "Online learning"],
    stage: "scaling",
    challenges: ["Parent acquisition costs", "Inconsistent local SEO"],
    tech: ["HubSpot", "Zoom"],
    firstName: "Priya",
    lastName: "Nair",
    title: "CEO",
    department: "Leadership",
    role: "Founder",
    email: "priya@brightpathtutoring.example",
    sourceType: "hunter",
    sourceName: "Hunter",
    score: 84,
    verification: "verified",
    outreach: "follow_up_required",
    daysAgo: 10,
    googleReviews: 64,
    googleRating: 4.6,
    overview: "Tutoring brand expanding across Chicagoland with hybrid online/offline delivery.",
    audience: "Parents of K-12 students",
    model: "Subscription and package tutoring",
    marketingOpp: "Service pages under-explain differentiation versus larger tutoring chains.",
    growthSignal: "Hiring tutors across three suburbs and launching a summer intensive program.",
    social: "Parent testimonial video shared on company LinkedIn last month.",
    buying: "Expansion into new suburbs without localized landing pages creates clear marketing need.",
    starters: [
      "Ask about summer intensive enrollment goals",
      "Mention suburban expansion and local landing page strategy",
    ],
  },
  {
    company: "Arcadia Legal Partners",
    description: "Boutique business law firm serving startups and mid-market companies.",
    website: "https://arcadialegal.example",
    industry: "Legal Services",
    niche: "Business law",
    city: "Denver",
    state: "CO",
    country: "United States",
    size: "11-50",
    employees: 22,
    revenue: "$5M–$10M",
    locations: 1,
    services: ["Corporate law", "Contracts", "Fundraising counsel"],
    stage: "established",
    challenges: ["Generic website", "Partner bios outdated"],
    tech: ["WordPress", "Clio"],
    firstName: "Ethan",
    lastName: "Brooks",
    title: "Managing Partner",
    department: "Leadership",
    role: "Founder",
    email: "ethan.brooks@arcadialegal.example",
    sourceType: "public_directory",
    sourceName: "Public business directory",
    score: 74,
    verification: "needs_more_information",
    outreach: "not_contacted",
    daysAgo: 9,
    overview: "Business law boutique positioning around startup and growth-company counsel.",
    audience: "Founders and CFOs",
    model: "Hourly and retainer legal services",
    marketingOpp: "Website copy could belong to any mid-size firm; little proof of startup specialization.",
    growthSignal: "Hired two associates focused on venture financing.",
    social: "Partner posted commentary on SAFE note trends.",
    buying: "Hiring + thought leadership without matching web presence creates brand upgrade opportunity.",
    starters: [
      "Reference their SAFE note commentary",
      "Ask how they want to be perceived versus larger firms",
    ],
  },
  {
    company: "Beacon Accounting Advisors",
    description: "CPA firm specializing in creative agencies and professional services.",
    website: "https://beaconaccounting.example",
    industry: "Professional Services",
    niche: "Creative agency accounting",
    city: "Atlanta",
    state: "GA",
    country: "United States",
    size: "11-50",
    employees: 27,
    revenue: "$2M–$5M",
    locations: 1,
    services: ["Bookkeeping", "Tax", "Fractional CFO"],
    stage: "early_growth",
    challenges: ["Niche not clearly communicated", "Referral dependence"],
    tech: ["WordPress", "QuickBooks"],
    firstName: "Andre",
    lastName: "Williams",
    title: "Managing Partner",
    department: "Leadership",
    role: "Founder",
    email: "andre@beaconaccounting.example",
    sourceType: "public_directory",
    sourceName: "Public business directory",
    score: 69,
    verification: "pending_verification",
    outreach: "not_contacted",
    daysAgo: 8,
    overview: "Accounting firm with an emerging niche focus on creative and professional services firms.",
    audience: "Agency founders and ops leaders",
    model: "Monthly accounting retainers",
    marketingOpp: "Homepage still reads like a general CPA firm; niche specialization is buried.",
    growthSignal: "Publishing a creative-agency financial health newsletter.",
    social: "Newsletter launch post.",
    buying: "Niche positioning opportunity, moderate budget likelihood.",
    starters: [
      "Reference their agency financial newsletter",
      "Ask how they want to own the creative-agency niche online",
    ],
  },
  {
    company: "Canvas & Co Brand Shop",
    description: "In-house brand studio for CPG packaging and retail campaigns.",
    website: "",
    industry: "Marketing Services",
    niche: "CPG packaging",
    city: "Los Angeles",
    state: "CA",
    country: "United States",
    size: "1-10",
    employees: 8,
    revenue: "$500K–$1M",
    locations: 1,
    services: ["Packaging design", "Retail campaigns"],
    stage: "startup",
    challenges: ["No website", "Lead gen via referrals only"],
    tech: ["Figma"],
    firstName: "Lena",
    lastName: "Park",
    title: "Founder",
    department: "Leadership",
    role: "Founder",
    email: "lena@canvasandco.example",
    sourceType: "manual",
    sourceName: "Manual research",
    score: 54,
    verification: "pending_verification",
    outreach: "not_contacted",
    daysAgo: 11,
    overview: "Small packaging-focused brand shop currently operating without a public website.",
    audience: "Emerging CPG brands",
    model: "Project-based design services",
    marketingOpp: "No website presence; brand credibility depends entirely on referrals and socials.",
    growthSignal: "Recently hired a second designer.",
    social: "Behance-linked packaging case studies shared on LinkedIn.",
    buying: "Likely too small / peer agency; lower ICP relevance for SimpliCreative.",
    starters: [
      "Ask whether they plan to launch a public site",
      "Discuss referral-to-inbound transition",
    ],
  },
  {
    company: "Nimbus Learning Labs",
    description: "Corporate L&D company building custom e-learning for enterprise teams.",
    website: "https://nimbuslearning.example",
    industry: "Education",
    niche: "Corporate e-learning",
    city: "London",
    state: "",
    country: "United Kingdom",
    size: "51-200",
    employees: 85,
    revenue: "$10M–$25M",
    locations: 2,
    services: ["Custom e-learning", "LMS implementation", "Workshops"],
    stage: "scaling",
    challenges: ["US market entry messaging unclear"],
    tech: ["Webflow", "Marketo"],
    firstName: "Oliver",
    lastName: "Hayes",
    title: "VP Commercial",
    department: "Sales",
    role: "Budget owner",
    email: "oliver.hayes@nimbuslearning.example",
    sourceType: "hunter",
    sourceName: "Hunter",
    score: 76,
    verification: "rejected",
    outreach: "not_interested",
    daysAgo: 25,
    overview: "UK-based L&D firm expanding enterprise e-learning offerings.",
    audience: "L&D leaders at mid-to-large enterprises",
    model: "Project + retainer services",
    marketingOpp: "US landing experience feels UK-centric and under-localized.",
    growthSignal: "Opened a US BD role and attended ATD conference.",
    social: "Conference recap post with photos from ATD.",
    buying: "Market-entry brand localization opportunity, though ICP fit may be secondary for current POC focus.",
    starters: [
      "Ask about US market-entry positioning",
      "Discuss localized case studies for American buyers",
    ],
  },
  verifiedSeed({
    company: "Lumen Dental Collective", website: "https://lumendental.example", industry: "Healthcare", niche: "Dental clinics",
    city: "Seattle", state: "WA", country: "United States", size: "51-200", employees: 120, revenue: "$10M–$25M",
    services: ["General dentistry", "Orthodontics", "Cosmetic"], challenges: ["Inconsistent clinic branding", "Low online booking"],
    firstName: "Priya", lastName: "Nair", title: "CMO", email: "priya.nair@lumendental.example",
    sourceType: "apollo", sourceName: "Apollo", score: 90, daysAgo: 9,
    overview: "Regional dental group with eight clinics across the Pacific Northwest.",
  }),
  verifiedSeed({
    company: "Meridian Hospitality Partners", website: "https://meridianhp.example", industry: "Hospitality", niche: "Resorts",
    city: "Scottsdale", state: "AZ", country: "United States", size: "201-500", employees: 340, revenue: "$50M–$100M",
    services: ["Resort management", "Events", "Spa"], challenges: ["Direct booking share low", "Fragmented property sites"],
    firstName: "Daniel", lastName: "Ortiz", title: "VP Marketing", email: "daniel.ortiz@meridianhp.example",
    sourceType: "hunter", sourceName: "Hunter", score: 87, daysAgo: 8,
    overview: "Resort operator managing five desert and coastal properties.",
  }),
  verifiedSeed({
    company: "Northwind Software Labs", website: "https://northwindlabs.example", industry: "Software / SaaS", niche: "DevOps tooling",
    city: "Toronto", state: "ON", country: "Canada", size: "51-200", employees: 95, revenue: "$5M–$10M",
    services: ["CI/CD platform", "Observability", "Developer docs"], challenges: ["Crowded category", "Weak homepage story"],
    firstName: "Chloe", lastName: "Bennett", title: "Head of Marketing", email: "chloe.bennett@northwindlabs.example",
    sourceType: "google_business", sourceName: "Google Business", score: 84, daysAgo: 7,
    overview: "Developer-tools company building pipeline automation for mid-size engineering teams.",
  }),
  verifiedSeed({
    company: "Atlas Design Studio", website: "https://atlasdesign.example", industry: "Design & Architecture", niche: "Commercial interiors",
    city: "Chicago", state: "IL", country: "United States", size: "11-50", employees: 38, revenue: "$2M–$5M",
    services: ["Interior design", "Space planning", "Project management"], challenges: ["Portfolio not showcased online", "Relies on referrals"],
    firstName: "Marcus", lastName: "Reed", title: "Founder", email: "marcus.reed@atlasdesign.example",
    sourceType: "public_directory", sourceName: "Public Directory", score: 79, daysAgo: 12, stage: "early_growth",
    overview: "Boutique interiors studio delivering offices and retail spaces across the Midwest.",
  }),
  verifiedSeed({
    company: "Evergreen Clean Energy", website: "https://evergreenclean.example", industry: "Clean Technology", niche: "Commercial solar",
    city: "Denver", state: "CO", country: "United States", size: "51-200", employees: 160, revenue: "$25M–$50M",
    services: ["Solar installation", "Battery storage", "Energy audits"], challenges: ["Complex offer education", "Long sales cycle"],
    firstName: "Hannah", lastName: "Cole", title: "CEO", email: "hannah.cole@evergreenclean.example",
    sourceType: "apollo", sourceName: "Apollo", score: 76, daysAgo: 10,
    overview: "Commercial solar installer expanding into battery storage across the Mountain West.",
  }),
  verifiedSeed({
    company: "Harborline Legal Group", website: "https://harborlinelegal.example", industry: "Legal Services", niche: "Corporate law",
    city: "Boston", state: "MA", country: "United States", size: "51-200", employees: 70, revenue: "$10M–$25M",
    services: ["Corporate", "IP", "Employment"], challenges: ["Dated website", "Thin thought-leadership content"],
    firstName: "Olivia", lastName: "Grant", title: "Managing Partner", email: "olivia.grant@harborlinelegal.example",
    sourceType: "hunter", sourceName: "Hunter", score: 72, daysAgo: 11, stage: "established",
    overview: "Mid-size corporate law firm advising growth-stage companies.",
  }),
];

export const mockLeads: Lead[] = seeds
  .map((seed, index) => buildLead(seed, index))
  .sort((a, b) => b.qualification.score - a.qualification.score);
