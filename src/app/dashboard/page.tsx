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
      <div className="scrollbar-none min-w-0 flex flex-1 flex-col gap-3 overflow-y-auto overflow-x-hidden">
        <KpiCards kpis={kpis} />
        {/* Charts take all remaining height; on short screens they keep a minimum and the page scrolls. */}
        <div className="min-h-[600px] flex-1 @container">
          <LeadCharts leads={leads} />
        </div>
      </div>
    </div>
  );
}
