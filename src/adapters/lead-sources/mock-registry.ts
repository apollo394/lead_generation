import type { LeadSourceAdapter, LeadSourceRegistry } from "./types";
import { mockLeads } from "@/mocks/leads";

class MockLeadSourceRegistry implements LeadSourceRegistry {
  private adapters = new Map<string, LeadSourceAdapter>();

  register(adapter: LeadSourceAdapter) {
    this.adapters.set(adapter.id, adapter);
  }

  get(id: string) {
    return this.adapters.get(id);
  }

  list() {
    return Array.from(this.adapters.values());
  }
}

export const leadSourceRegistry = new MockLeadSourceRegistry();

const sourceTypes = Array.from(new Set(mockLeads.map((l) => l.source.type)));

for (const type of sourceTypes) {
  leadSourceRegistry.register({
    id: `mock_${type}`,
    name: `Mock ${type}`,
    type,
    async discover() {
      return mockLeads.filter((l) => l.source.type === type);
    },
  });
}
