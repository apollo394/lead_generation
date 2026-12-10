import type { IcpFilter, IcpProfile, IcpSection } from "@/types";
import {
  categoryLabels,
  categoryOrder,
  filterFromCatalog,
  getCatalogEntry,
  type IcpCategory,
} from "@/config/icp-fields";
import type { IcpFilterKey, IcpFilterSelection } from "@/types";

function seeded(
  key: IcpFilterKey,
  id: string,
  selected: IcpFilterSelection,
  description?: string
): IcpFilter {
  const entry = getCatalogEntry(key);
  if (!entry) throw new Error(`Unknown ICP catalog key: ${key}`);
  const filter = filterFromCatalog(entry, selected, id);
  return description ? { ...filter, description } : filter;
}

const sectionDescriptions: Record<IcpCategory, string> = {
  company: "Who the company is and where it operates.",
  business: "Maturity and commercial signals that suggest a fit.",
  decision_maker: "Who we want to reach inside the company.",
  technology: "Digital presence and tooling signals.",
};

export function createDefaultIcpProfile(): IcpProfile {
  const byCategory: Record<IcpCategory, IcpFilter[]> = {
    company: [
      seeded(
        "industry",
        "f_industry",
        ["Healthcare", "Hospitality", "Software / SaaS", "Design & Architecture"],
        "Target industries for SimpliCreative engagements"
      ),
      seeded(
        "company_size",
        "f_size",
        ["11-50", "51-200", "201-500"],
        "Prefer mid-market teams that can fund creative work"
      ),
      seeded("location_country", "f_country", ["United States", "Canada"], "Primary geographic focus"),
    ],
    business: [
      seeded(
        "growth_stage",
        "f_growth",
        ["early_growth", "scaling", "established"],
        "Companies actively growing or scaling"
      ),
    ],
    decision_maker: [
      seeded(
        "job_title",
        "f_title",
        ["Marketing", "Brand", "Founder", "CMO", "CEO"],
        "Marketing or founder decision-makers"
      ),
    ],
    technology: [
      seeded(
        "has_website",
        "f_website",
        true,
        "Prefer companies with an existing digital presence to evaluate"
      ),
    ],
  };

  const sections: IcpSection[] = categoryOrder.map((category) => ({
    id: `sec_${category}`,
    title: categoryLabels[category],
    description: sectionDescriptions[category],
    filters: byCategory[category],
  }));

  return { id: "icp_default", name: "SimpliCreative Core ICP", sections };
}

export const mockIcpProfiles: IcpProfile[] = [createDefaultIcpProfile()];
