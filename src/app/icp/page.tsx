"use client";

import { DiscoveryJobs } from "@/components/icp/discovery-jobs";
import { IcpBuilder } from "@/components/icp/icp-builder";
import { CountPill, PageHeader } from "@/components/shared/page-header";
import { estimateResultCount } from "@/services/qualification/filter-leads";
import { useActiveIcp } from "@/store/icp-store";
import { useLeadStore } from "@/store/lead-store";

export default function IcpPage() {
  const leads = useLeadStore((s) => s.leads);
  const profile = useActiveIcp();

  return (
    <div className="flex h-full min-w-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        title="ICP Builder"
        description="Define who is worth discovering, then run discovery jobs. Discovered leads always go to human verification."
        aside={
          <CountPill>
            <span className="font-semibold text-zinc-900 tabular-nums">
              {estimateResultCount(leads, profile)}
            </span>{" "}
            of <span className="font-semibold text-zinc-900 tabular-nums">{leads.length}</span>{" "}
            leads match {profile?.name ?? "this ICP"}
          </CountPill>
        }
      />
      <div className="scrollbar-none min-w-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden">
        <IcpBuilder />
        <DiscoveryJobs />
      </div>
    </div>
  );
}
