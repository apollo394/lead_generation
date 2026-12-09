import type { LeadRepository } from "./types";
import type { Lead } from "@/types";
import { mockLeads } from "@/mocks/leads";

const STORAGE_KEY = "simpli-lead-gen-repository";

/** Future Supabase repository can implement the same LeadRepository interface. */
export class LocalLeadRepository implements LeadRepository {
  async list(): Promise<Lead[]> {
    if (typeof window === "undefined") return mockLeads;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return mockLeads;
    try {
      return JSON.parse(raw) as Lead[];
    } catch {
      return mockLeads;
    }
  }

  async getById(id: string) {
    const leads = await this.list();
    return leads.find((l) => l.id === id) || null;
  }

  async save(lead: Lead) {
    const leads = await this.list();
    const next = leads.some((l) => l.id === lead.id)
      ? leads.map((l) => (l.id === lead.id ? lead : l))
      : [...leads, lead];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return lead;
  }

  async saveMany(leads: Lead[]) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
    return leads;
  }

  async reset() {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(mockLeads));
    return mockLeads;
  }
}

export const localLeadRepository = new LocalLeadRepository();
