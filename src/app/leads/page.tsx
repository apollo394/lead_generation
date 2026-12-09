"use client";

import { Suspense, useMemo } from "react";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { LeadCharts } from "@/components/dashboard/lead-charts";
import { IcpBuilder } from "@/components/leads/icp-builder";
import { LeadsTable } from "@/components/leads/leads-table";
import { ClientOnly } from "@/components/shared/client-only";
import {
  computeDashboardKpis,
  filterLeadsByIcp,
} from "@/services/qualification/filter-leads";
import { useLeadStore } from "@/store/lead-store";

export default function LeadsPage() {
  const leads = useLeadStore((s) => s.leads);
  const filters = useLeadStore((s) => s.activeFilters);

  const filteredLeads = useMemo(() => filterLeadsByIcp(leads, filters), [leads, filters]);
  const kpis = useMemo(() => computeDashboardKpis(leads), [leads]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-zinc-200 bg-white/80 px-6 py-4 backdrop-blur">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.08em] text-teal-700">
              Step 1 · Discovery
            </div>
            <h1 className="mt-1 text-xl font-semibold tracking-tight text-zinc-900">
              Qualified Leads
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-zinc-500">
              Configure your ICP, review source-attributed prospects, and move the strongest matches
              into human verification.
            </p>
          </div>
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-500">
            Showing <span className="font-semibold text-zinc-800">{filteredLeads.length}</span> of{" "}
            <span className="font-semibold text-zinc-800">{leads.length}</span> leads for active ICP
          </div>
        </div>
      </header>

      <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto px-6 py-5">
        <KpiCards kpis={kpis} />
        <Suspense
          fallback={
            <div className="h-[220px] rounded-xl border border-zinc-200 bg-white" />
          }
        >
          <ClientOnly
            fallback={
              <div className="h-[220px] rounded-xl border border-zinc-200 bg-white" />
            }
          >
            <LeadCharts leads={leads} />
          </ClientOnly>
        </Suspense>
        <IcpBuilder />
        <Suspense
          fallback={
            <div className="h-64 rounded-xl border border-zinc-200 bg-white" />
          }
        >
          <ClientOnly
            fallback={
              <div className="flex h-64 items-center justify-center rounded-xl border border-zinc-200 bg-white text-sm text-zinc-500">
                Loading leads table…
              </div>
            }
          >
            <LeadsTable leads={filteredLeads} />
          </ClientOnly>
        </Suspense>
      </div>
    </div>
  );
}
