"use client";

import { Suspense, useCallback, useMemo, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { LeadQuickView } from "@/components/leads/lead-quick-view";
import { ContactPanel } from "@/components/qualified/contact-panel";
import {
  QualifiedTable,
  type QualifiedRow,
} from "@/components/qualified/qualified-table";
import { CountPill, PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { UploadWizard } from "@/components/verification/upload-wizard";
import { isContactStage } from "@/lib/lead-utils";
import { useContactStore } from "@/store/contact-store";
import { useLeadStore } from "@/store/lead-store";

function QualifiedWorkspace() {
  const searchParams = useSearchParams();
  const leads = useLeadStore((s) => s.leads);
  const candidatesByLead = useContactStore((s) => s.candidatesByLead);
  const primaryByLead = useContactStore((s) => s.primaryByLead);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    searchParams.get("lead") ?? undefined,
  );
  const [quickViewId, setQuickViewId] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const rows = useMemo<QualifiedRow[]>(
    () =>
      leads.filter(isContactStage).map((lead) => {
        const candidates = candidatesByLead[lead.id] ?? [];
        return {
          lead,
          inOutreach: lead.status === "contact_identified",
          contactsFound: candidates.length,
          primary: candidates.find((c) => c.id === primaryByLead[lead.id]),
        };
      }),
    [leads, candidatesByLead, primaryByLead],
  );

  const selectedRow = rows.find((r) => r.lead.id === selectedId);
  const selected = selectedRow?.lead;
  const needContact = rows.filter((r) => !r.primary).length;
  const quickLead = leads.find((l) => l.id === quickViewId) ?? null;

  const handleSelect = useCallback((id: string) => {
    setSelectedId(id);
    // When the panel is stacked under the table (narrow layouts), bring it into view.
    requestAnimationFrame(() =>
      panelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      }),
    );
  }, []);
  const handleQuickView = useCallback((id: string) => setQuickViewId(id), []);

  return (
    <div className="flex h-full min-w-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        title="Qualified Leads"
        description="Verified companies. Find and confirm the right contact person before outreach."
        aside={
          <CountPill>
            <span className="font-semibold text-zinc-900">{rows.length}</span>{" "}
            qualified ·{" "}
            <span className="font-semibold text-zinc-900">{needContact}</span>{" "}
            need a contact
          </CountPill>
        }
      />
      <div className="scrollbar-none @container min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="grid min-w-0 items-start gap-3 @4xl:grid-cols-[minmax(0,1fr)_minmax(340px,440px)]">
          <QualifiedTable
            rows={rows}
            selectedId={selected?.id}
            onSelect={handleSelect}
            onQuickView={handleQuickView}
          />
          <div ref={panelRef} className="min-w-0 @4xl:sticky @4xl:top-0">
            {selected ? (
              <ContactPanel
                key={selected.id}
                lead={selected}
                inOutreach={selectedRow?.inOutreach ?? false}
              />
            ) : (
              <div className="bento-tile flex min-h-[200px] items-center justify-center p-8 text-center text-sm text-zinc-500">
                {rows.length === 0
                  ? "Approve leads in Lead Verification and they will appear here."
                  : "Select a qualified lead to find and confirm its primary contact."}
              </div>
            )}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border-2 border-dashed border-teal-500 bg-teal-50 px-4 py-3">
          <Button
            variant="success"
            size="lg"
            className="h-11 px-5 text-base font-semibold shadow-md"
            onClick={() => setUploadOpen(true)}
          >
            <FileUp className="h-5 w-5" /> Add qualified leads
          </Button>
          <div className="min-w-0 flex-1 text-sm text-teal-900">
            Already verified some leads and have their contacts? Upload a CSV
            and they land here directly.
            <span className="block text-xs text-teal-700/80">
              The contact in your file becomes the primary contact. Nothing is
              contacted automatically.
            </span>
          </div>
        </div>
      </div>
      {uploadOpen && (
        <UploadWizard mode="qualified" onClose={() => setUploadOpen(false)} />
      )}
      <LeadQuickView
        lead={quickLead}
        open={Boolean(quickLead)}
        onClose={() => setQuickViewId(null)}
      />
    </div>
  );
}

export default function QualifiedPage() {
  return (
    <Suspense
      fallback={
        <div className="bento-tile flex h-full items-center justify-center text-sm text-zinc-500">
          Loading qualified leads…
        </div>
      }
    >
      <QualifiedWorkspace />
    </Suspense>
  );
}
