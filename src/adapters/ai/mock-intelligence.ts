import type { LeadIntelligenceService, OutreachDraftService } from "./types";
import { buildSuggestedDraft } from "@/services/outreach/draft-service";
import type { Lead } from "@/types";

/** Swap for a real AI research provider behind the same interface. */
export const mockIntelligenceService: LeadIntelligenceService = {
  async research(lead: Lead) {
    return lead.intelligence;
  },
};

export const mockOutreachDraftService: OutreachDraftService = {
  async suggestDraft(lead, templateId) {
    return buildSuggestedDraft(lead, templateId);
  },
};
