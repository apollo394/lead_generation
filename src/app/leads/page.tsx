"use client";

import { useMemo } from "react";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { LeadCharts } from "@/components/dashboard/lead-charts";
import { IcpBuilder } from "@/components/leads/icp-builder";
import { LeadsTable } from "@/components/leads/leads-table";
import {
  computeDashboardKpis,
  filterLeadsByIcp,
} from "@/services/qualification/filter-leads";
import { useLeadStore } from "@/store/lead-store";

export default function LeadsPage() {
  const leads = useLeadStore((s) => s.leads);
  const filters = useLeadStore((s) => s.activeFilters);

  const filteredLeads = useMemo(
    () =>
      filterLeadsByIcp(leads, filters).slice().sort((a, b) => {
        // Prioritize highest ICP match, then verification readiness
        if (b.qualification.score !== a.qualification.score) {
          return b.qualification.score - a.qualification.score;
        }
        const rank: Record<string, number> = {
          pending_verification: 3,
          in_review: 2,
          needs_more_information: 1,
          verified: 0,
          rejected: -1,
        };
        return (rank[b.verification.status] ?? 0) - (rank[a.verification.status] ?? 0);
      }),
    [leads, filters]
  );
  const kpis = useMemo(() => computeDashboardKpis(leads), [leads]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      <header className="bento-tile flex shrink-0 items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium uppercase tracking-[0.08em] text-teal-700">
            Step 1 · Discovery
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
            <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">Qualified Leads</h1>
            <p className="min-w-[260px] max-w-2xl flex-1 text-base leading-snug text-zinc-500">
              Configure your ICP, review source-attributed prospects, and move the strongest matches
              into human verification.
            </p>
          </div>
        </div>
        <div className="shrink-0 self-center whitespace-nowrap rounded-lg bg-zinc-50 px-3 py-1.5 text-sm text-zinc-600">
          Showing <span className="font-semibold text-zinc-900">{filteredLeads.length}</span> of{" "}
          <span className="font-semibold text-zinc-900">{leads.length}</span> leads for active ICP
        </div>
      </header>

      <div className="scrollbar-none flex-1 space-y-3 overflow-y-auto">
        <KpiCards kpis={kpis} />
        <LeadCharts leads={leads} />
        <IcpBuilder />
        <LeadsTable leads={filteredLeads} />
      </div>
    </div>
  );
}
