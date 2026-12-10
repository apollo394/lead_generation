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
];
