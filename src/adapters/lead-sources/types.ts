import type { Lead, LeadSourceType } from "@/types";

/** Provider-agnostic lead discovery adapter */
export interface LeadSourceAdapter {
  readonly id: string;
  readonly name: string;
  readonly type: LeadSourceType;
  discover(filters?: Record<string, unknown>): Promise<Lead[]>;
}

export interface LeadSourceRegistry {
  register(adapter: LeadSourceAdapter): void;
  get(id: string): LeadSourceAdapter | undefined;
  list(): LeadSourceAdapter[];
}
