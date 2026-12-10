import type { IcpFilterKey } from "@/types";

export interface IcpFieldConfig {
  key: IcpFilterKey;
  label: string;
  description: string;
  category: "company" | "business" | "decision_maker" | "technology";
  operator: "in" | "boolean" | "range";
  options?: string[];
}

/** Keep the demo filter catalog lean — 6 primary filters. */
export const icpFieldCatalog: IcpFieldConfig[] = [
  {
    key: "industry",
    label: "Industry",
    description: "Primary industry classification",
    category: "company",
    operator: "in",
    options: [
      "Healthcare",
      "Hospitality",
      "Software / SaaS",
      "Design & Architecture",
      "Education",
      "Clean Technology",
      "Legal Services",
      "Professional Services",
      "Marketing Services",
    ],
  },
  {
    key: "company_size",
    label: "Company size",
    description: "Employee band",
    category: "company",
    operator: "in",
    options: ["1-10", "11-50", "51-200", "201-500"],
  },
  {
    key: "location_country",
    label: "Country",
    description: "Company country",
    category: "company",
    operator: "in",
    options: ["United States", "Canada", "United Kingdom"],
  },
  {
    key: "growth_stage",
    label: "Growth stage",
    description: "Business maturity",
    category: "business",
    operator: "in",
    options: ["startup", "early_growth", "scaling", "established"],
  },
  {
    key: "job_title",
    label: "Job title",
    description: "Decision-maker title keywords",
    category: "decision_maker",
    operator: "in",
    options: ["CEO", "CMO", "Founder", "VP Marketing", "Head of Marketing", "SVP Brand"],
  },
  {
    key: "has_website",
    label: "Website available",
    description: "Company has a public website",
    category: "technology",
    operator: "boolean",
  },
];

export const categoryLabels = {
  company: "Company information",
  business: "Business requirements",
  decision_maker: "Decision-maker information",
  technology: "Technology and online presence",
};
