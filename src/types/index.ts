/** Domain models for SimpliCreative Lead Generation Platform */

export type LeadSourceType =
  | "phantombuster"
  | "apollo"
  | "google_business"
  | "hunter"
  | "public_directory"
  | "manual"
  | "other";

export type QualificationLabel =
  | "high_match"
  | "good_match"
  | "needs_review"
  | "low_match";

export type VerificationStatus =
  | "pending_verification"
  | "in_review"
  | "verified"
  | "rejected"
  | "needs_more_information";

export type OutreachStatus =
  | "not_contacted"
  | "draft_ready"
  | "contacted"
  | "follow_up_required"
  | "responded"
  | "not_interested";

export type CompanySize =
  | "1-10"
  | "11-50"
  | "51-200"
  | "201-500"
  | "501-1000"
  | "1000+";

export type GrowthStage =
  | "startup"
  | "early_growth"
  | "scaling"
  | "established"
  | "enterprise";

export type EvidenceKind = "observed" | "inferred" | "illustrative";

export type ActivityType =
  | "discovered"
  | "qualified"
  | "verification_started"
  | "verified"
  | "rejected"
  | "note_added"
  | "draft_created"
  | "draft_updated"
  | "outreach_marked_sent"
  | "response_recorded"
  | "follow_up_scheduled"
  | "follow_up_completed"
  | "status_changed"
  | "details_edited";

export interface LeadSource {
  id: string;
  name: string;
  type: LeadSourceType;
  referenceUrl?: string;
  discoveredAt: string;
}

export interface CompanyLocation {
  city: string;
  state?: string;
  country: string;
}

export interface Company {
  id: string;
  name: string;
  description: string;
  website?: string;
  industry: string;
  niche?: string;
  location: CompanyLocation;
  companySize: CompanySize;
  employeeCount?: number;
  annualRevenue?: string;
  locationCount?: number;
  businessType?: string;
  servicesOffered: string[];
  growthStage: GrowthStage;
  challenges?: string[];
  technologies?: string[];
  hasWebsite: boolean;
  hasLinkedIn: boolean;
  hasGoogleBusiness: boolean;
  googleBusinessUrl?: string;
  linkedInUrl?: string;
  googleReviewCount?: number;
  googleReviewRating?: number;
  websitePages?: { label: string; url: string }[];
  organizationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email?: string;
  jobTitle: string;
  department?: string;
  decisionMakerRole?: string;
  linkedInUrl?: string;
  phone?: string;
}

export interface QualificationCriterion {
  key: string;
  label: string;
  matched: boolean;
  weight: number;
  detail?: string;
}

export interface QualificationRecord {
  score: number;
  label: QualificationLabel;
  matchingCriteria: QualificationCriterion[];
  missingInformation: string[];
  qualificationReasons: string[];
  lowRelevanceReasons: string[];
  evaluatedAt: string;
}

export interface EvidenceItem {
  id: string;
  title: string;
  context: string;
  sourceName: string;
  sourceUrl?: string;
  date?: string;
  kind: EvidenceKind;
}

export interface IntelligenceInsight {
  id: string;
  category:
    | "business_overview"
    | "marketing_opportunity"
    | "growth_signal"
    | "social_activity"
    | "buying_signal"
    | "conversation_starter";
  title: string;
  summary: string;
  kind: EvidenceKind;
  evidenceIds: string[];
}

export interface LeadIntelligence {
  leadId: string;
  overview: string;
  targetAudience?: string;
  businessModel?: string;
  insights: IntelligenceInsight[];
  evidence: EvidenceItem[];
  conversationStarters: string[];
  generatedAt: string;
  isMock: boolean;
}

export interface VerificationChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  required?: boolean;
}

export interface LeadVerification {
  status: VerificationStatus;
  checklist: VerificationChecklistItem[];
  notes: string;
  rejectionReason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface EmailDraft {
  id: string;
  leadId: string;
  recipient: string;
  subject: string;
  body: string;
  openingLine?: string;
  valueProposition?: string;
  callToAction?: string;
  templateId?: string;
  updatedAt: string;
}

export interface OutreachRecord {
  id: string;
  leadId: string;
  status: OutreachStatus;
  channel: "email" | "linkedin" | "phone" | "other";
  notes?: string;
  contactedAt?: string;
  responseNotes?: string;
  respondedAt?: string;
  followUpDate?: string;
  followUpNotes?: string;
  followUpCompleted?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  type: ActivityType;
  description: string;
  metadata?: Record<string, string>;
  createdAt: string;
}

export interface Lead {
  id: string;
  organizationId: string;
  company: Company;
  contact: Contact;
  source: LeadSource;
  qualification: QualificationRecord;
  verification: LeadVerification;
  intelligence: LeadIntelligence;
  outreachStatus: OutreachStatus;
  draft?: EmailDraft;
  outreach?: OutreachRecord;
  activities: LeadActivity[];
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export type IcpFilterKey =
  | "industry"
  | "niche"
  | "location_country"
  | "location_state"
  | "location_city"
  | "company_size"
  | "employee_count_min"
  | "employee_count_max"
  | "annual_revenue"
  | "location_count_min"
  | "budget_range"
  | "business_type"
  | "services_offered"
  | "growth_stage"
  | "challenges"
  | "job_title"
  | "department"
  | "decision_maker_role"
  | "technologies"
  | "has_website"
  | "has_linkedin"
  | "has_google_business"
  | "has_google_reviews";

export interface IcpFilter {
  id: string;
  key: IcpFilterKey;
  label: string;
  description?: string;
  operator: "equals" | "in" | "contains" | "range" | "boolean";
  value: string | string[] | boolean | { min?: number; max?: number };
}

export interface IcpProfile {
  id: string;
  name: string;
  description?: string;
  filters: IcpFilter[];
  createdAt: string;
  updatedAt: string;
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  description?: string;
}

export interface DashboardKpis {
  totalDiscovered: number;
  qualified: number;
  pendingVerification: number;
  verified: number;
  readyForOutreach: number;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface LeadSourceBreakdown {
  source: string;
  count: number;
}
