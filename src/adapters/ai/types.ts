import type { EmailDraft, Lead, LeadIntelligence } from "@/types";

export interface LeadIntelligenceService {
  research(lead: Lead): Promise<LeadIntelligence>;
}

export interface OutreachDraftService {
  suggestDraft(lead: Lead, templateId?: string): Promise<Omit<EmailDraft, "id" | "updatedAt">>;
}
