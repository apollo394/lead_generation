"use client";

import { useMemo } from "react";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { LeadCharts } from "@/components/dashboard/lead-charts";
import { CountPill, PageHeader } from "@/components/shared/page-header";
import { computeDashboardKpis } from "@/services/qualification/filter-leads";
import { useLeadStore } from "@/store/lead-store";

export default function DashboardPage() {
  const leads = useLeadStore((s) => s.leads);
  const kpis = useMemo(() => computeDashboardKpis(leads), [leads]);

  return (
    <div className="flex h-full min-w-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        title="Dashboard"
        description="Pipeline health across the five-step workflow: discovery, verification, contacts and outreach."
        aside={
          <CountPill>
            <span className="font-semibold text-zinc-900 tabular-nums">{leads.length}</span> leads
            in pipeline
          </CountPill>
        }
      />
      <div className="scrollbar-none min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        {/* One centred column: the KPI row and the charts share the same width, with margin either side. */}
        <div className="mx-auto flex min-h-full w-full max-w-[1080px] min-w-0 flex-col gap-3">
          <KpiCards kpis={kpis} />
          <div className="min-h-[600px] flex-1 @container">
            <LeadCharts leads={leads} />
          </div>
        </div>
      </div>
    </div>
  );
}
