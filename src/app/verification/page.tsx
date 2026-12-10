"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VerificationBadge } from "@/components/shared/status-badge";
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
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      <header className="bento-tile flex shrink-0 items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium uppercase tracking-[0.08em] text-teal-700">
            Step 2 · Human verification
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
            <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">
              Lead Verification Workspace
            </h1>
            <p className="min-w-[260px] max-w-2xl flex-1 text-base leading-snug text-zinc-500">
              Inspect evidence, research intelligence, and decide who is worth contacting.
            </p>
          </div>
        </div>
        <div className="shrink-0 self-center whitespace-nowrap rounded-lg bg-zinc-50 px-3 py-1.5 text-sm text-zinc-600">
          <span className="font-semibold text-zinc-900">{queue.length}</span> in current queue
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="bento-tile min-h-0 overflow-hidden lg:h-full">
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

        <div className="scrollbar-none min-h-0 overflow-y-auto">
          {selected ? (
            <div className="flex flex-col gap-3 pb-1">
              {/* Opaque canvas-coloured wrapper so scrolled content never shows behind the sticky title */}
              <div className="sticky top-0 z-30 bg-[var(--background)]">
              <div className="bento-tile flex h-14 items-center justify-between gap-3 border-teal-200 bg-teal-50 px-5 shadow-[inset_4px_0_0_0_#0f766e,0_8px_24px_rgba(15,118,110,0.10)]">
                <div className="min-w-0 pl-1">
                  <div className="truncate text-[15px] font-semibold text-teal-950">
                    {selected.company.name}
                  </div>
                  <div className="truncate text-xs text-teal-800/70">
                    {selected.contact.fullName} · {selected.contact.jobTitle}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <VerificationBadge status={selected.verification.status} />
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={index <= 0}
                    onClick={() => index > 0 && setSelectedId(queue[index - 1].id)}
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!(index >= 0 && index < queue.length - 1)}
                    onClick={() =>
                      index >= 0 &&
                      index < queue.length - 1 &&
                      setSelectedId(queue[index + 1].id)
                    }
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              </div>

              <LeadProfilePanel lead={selected} />

              <VerificationActions
                lead={selected}
                layout="stacked"
                hasPrev={index > 0}
                hasNext={index >= 0 && index < queue.length - 1}
                onPrev={() => index > 0 && setSelectedId(queue[index - 1].id)}
                onNext={() =>
                  index >= 0 && index < queue.length - 1 && setSelectedId(queue[index + 1].id)
                }
              />
            </div>
          ) : (
            <div className="bento-tile flex h-full items-center justify-center p-8 text-sm text-zinc-500">
              Select a lead from the verification queue to begin research.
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
        <div className="bento-tile flex h-full items-center justify-center text-sm text-zinc-500">
          Loading verification workspace…
        </div>
      }
    >
      <VerificationWorkspace />
    </Suspense>
  );
}
