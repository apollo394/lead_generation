import type { IcpProfile } from "@/types";
import { defaultIcpFilters } from "./leads";

const POC_STAMP = "2026-03-01T12:00:00.000Z";

export const mockIcpProfiles: IcpProfile[] = [
  {
    id: "icp_default",
    name: "SimpliCreative Core ICP",
    description:
      "Mid-market companies with digital presence gaps, growth signals, and marketing decision-makers.",
    filters: defaultIcpFilters,
    createdAt: POC_STAMP,
    updatedAt: POC_STAMP,
  },
  {
    id: "icp_healthcare",
    name: "Multi-location Healthcare",
    description: "Clinic groups and specialty practices expanding locations.",
    filters: [
      {
        id: "hf1",
        key: "industry",
        label: "Industry",
        operator: "in",
        value: ["Healthcare"],
      },
      {
        id: "hf2",
        key: "location_count_min",
        label: "Min locations",
        operator: "range",
        value: { min: 2 },
      },
      {
        id: "hf3",
        key: "has_google_business",
        label: "Google Business Profile",
        operator: "boolean",
        value: true,
      },
    ],
    createdAt: POC_STAMP,
    updatedAt: POC_STAMP,
  },
];
