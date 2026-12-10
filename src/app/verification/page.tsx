"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CountPill, PageHeader } from "@/components/shared/page-header";
import { VerificationBadge } from "@/components/shared/status-badge";
import { LeadProfilePanel } from "@/components/verification/lead-profile-panel";
import { UploadWizard } from "@/components/verification/upload-wizard";
import { VerificationActions } from "@/components/verification/verification-actions";
import { VerificationQueue } from "@/components/verification/verification-queue";
import { PRE_VERIFIED_STATUSES } from "@/lib/lead-utils";
import { useLeadStore } from "@/store/lead-store";
import type { LeadSourceType } from "@/types";

const NEEDS_ATTENTION = ["pending_verification", "in_review", "needs_more_information"];

function VerificationWorkspace() {
  const searchParams = useSearchParams();
  const leads = useLeadStore((s) => s.leads);
  const deepLinkId = searchParams.get("lead");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(deepLinkId ? "all" : "queue");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | undefined>(deepLinkId ?? undefined);
  const [uploadOpen, setUploadOpen] = useState(false);

  // Step 3 only ever shows leads that are not yet verified; approved leads move to Qualified Leads.
  const preVerified = useMemo(
    () => leads.filter((l) => PRE_VERIFIED_STATUSES.includes(l.status)),
    [leads]
  );

  const sources = useMemo(
    () => Array.from(new Set(preVerified.map((l) => l.source.type))) as LeadSourceType[],
    [preVerified]
  );

  const queue = useMemo(() => {
    const q = query.trim().toLowerCase();
    return preVerified
      .filter((lead) => {
        if (statusFilter === "queue") return NEEDS_ATTENTION.includes(lead.status);
        if (statusFilter !== "all" && lead.status !== statusFilter) return false;
        return true;
      })
      .filter((lead) => sourceFilter === "all" || lead.source.type === sourceFilter)
      .filter((lead) => {
        if (!q) return true;
        return (
          lead.company.name.toLowerCase().includes(q) ||
          lead.contact.fullName.toLowerCase().includes(q) ||
          lead.company.location.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.qualification.score - a.qualification.score);
  }, [preVerified, query, statusFilter, sourceFilter]);

  // Derived selection: falls back to the first queue item when the chosen lead leaves the queue.
  const selected = queue.find((l) => l.id === selectedId) ?? queue[0];
  const index = selected ? queue.findIndex((l) => l.id === selected.id) : -1;

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      <PageHeader
        title="Lead Verification"
        description="Inspect evidence and research, then decide who is worth contacting. Nothing moves on without a human decision."
        aside={
          <>
            <CountPill>
              <span className="font-semibold text-zinc-900">{queue.length}</span> in current queue
            </CountPill>
            <Button variant="outline" onClick={() => setUploadOpen(true)}>
              <Upload className="h-4 w-4" /> Upload leads
            </Button>
          </>
        }
      />
      {uploadOpen && <UploadWizard onClose={() => setUploadOpen(false)} />}

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="bento-tile min-h-0 overflow-hidden lg:h-full">
          <VerificationQueue
            leads={queue}
            selectedId={selected?.id}
            onSelect={setSelectedId}
            query={query}
            onQueryChange={setQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            sourceFilter={sourceFilter}
            onSourceFilterChange={setSourceFilter}
            sources={sources}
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
                      {selected.contact.fullName}
                      {selected.contact.jobTitle ? ` · ${selected.contact.jobTitle}` : ""}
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
                key={selected.id}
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
            <div className="bento-tile flex h-full items-center justify-center p-8 text-center text-sm text-zinc-500">
              {preVerified.length === 0
                ? "No leads to verify yet. Run a discovery job or upload a CSV to fill the queue."
                : "Select a lead from the verification queue to begin research."}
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
