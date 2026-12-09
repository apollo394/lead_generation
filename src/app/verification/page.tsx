"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LeadProfilePanel } from "@/components/verification/lead-profile-panel";
import { VerificationActions } from "@/components/verification/verification-actions";
import { VerificationQueue } from "@/components/verification/verification-queue";
import { useLeadStore } from "@/store/lead-store";

function VerificationWorkspace() {
  const searchParams = useSearchParams();
  const leads = useLeadStore((s) => s.leads);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("queue");
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  const queue = useMemo(() => {
    return leads
      .filter((lead) => {
        if (statusFilter === "queue") {
          return ["pending_verification", "in_review", "needs_more_information"].includes(
            lead.verification.status
          );
        }
        if (statusFilter !== "all" && lead.verification.status !== statusFilter) return false;
        return true;
      })
      .filter((lead) => {
        const q = query.toLowerCase();
        if (!q) return true;
        return (
          lead.company.name.toLowerCase().includes(q) ||
          lead.contact.fullName.toLowerCase().includes(q) ||
          lead.company.location.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.qualification.score - a.qualification.score);
  }, [leads, query, statusFilter]);

  useEffect(() => {
    const fromQuery = searchParams.get("lead");
    if (fromQuery && leads.some((l) => l.id === fromQuery)) {
      setSelectedId(fromQuery);
      return;
    }
    if (!selectedId && queue[0]) setSelectedId(queue[0].id);
    if (selectedId && !queue.some((l) => l.id === selectedId) && queue[0]) {
      setSelectedId(queue[0].id);
    }
  }, [searchParams, leads, queue, selectedId]);

  const selected = leads.find((l) => l.id === selectedId) || queue[0];
  const index = selected ? queue.findIndex((l) => l.id === selected.id) : -1;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-zinc-200 bg-white px-6 py-3">
        <div className="text-xs font-medium uppercase tracking-[0.08em] text-teal-700">
          Step 2 · Human verification
        </div>
        <div className="mt-0.5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-zinc-900">
              Lead Verification Workspace
            </h1>
            <p className="text-sm text-zinc-500">
              Inspect evidence, research intelligence, and decide who is worth contacting.
            </p>
          </div>
          <div className="text-xs text-zinc-500">
            {queue.length} in current queue · highest-priority screen
          </div>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)_360px]">
        <div className="min-h-0 overflow-hidden border-b border-zinc-200 lg:border-b-0">
          <VerificationQueue
            leads={queue}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            query={query}
            onQueryChange={setQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
          />
        </div>

        <div className="min-h-0 overflow-hidden border-b border-zinc-200 lg:border-b-0">
          {selected ? (
            <LeadProfilePanel lead={selected} />
          ) : (
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-500">
              Select a lead from the verification queue to begin research.
            </div>
          )}
        </div>

        <div className="min-h-0 overflow-hidden">
          {selected ? (
            <VerificationActions
              lead={selected}
              hasPrev={index > 0}
              hasNext={index >= 0 && index < queue.length - 1}
              onPrev={() => index > 0 && setSelectedId(queue[index - 1].id)}
              onNext={() =>
                index >= 0 && index < queue.length - 1 && setSelectedId(queue[index + 1].id)
              }
            />
          ) : (
            <div className="flex h-full items-center justify-center p-8 text-sm text-zinc-500">
              Verification actions will appear here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerificationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center text-sm text-zinc-500">
          Loading verification workspace…
        </div>
      }
    >
      <VerificationWorkspace />
    </Suspense>
  );
}
