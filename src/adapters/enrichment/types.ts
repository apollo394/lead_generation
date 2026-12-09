import type { Company, Contact } from "@/types";

export interface LeadEnrichmentService {
  enrichCompany(companyId: string): Promise<Partial<Company>>;
  enrichContact(contactId: string): Promise<Partial<Contact>>;
}
