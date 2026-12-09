import type { EmailTemplate, IcpProfile, Lead } from "@/types";

export interface LeadRepository {
  list(): Promise<Lead[]>;
  getById(id: string): Promise<Lead | null>;
  save(lead: Lead): Promise<Lead>;
  saveMany(leads: Lead[]): Promise<Lead[]>;
  reset(): Promise<Lead[]>;
}

export interface IcpRepository {
  list(): Promise<IcpProfile[]>;
  save(profile: IcpProfile): Promise<IcpProfile>;
  remove(id: string): Promise<void>;
}

export interface TemplateRepository {
  list(): Promise<EmailTemplate[]>;
}
