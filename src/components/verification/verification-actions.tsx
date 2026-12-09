"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Pencil,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IntelligencePanel } from "@/components/verification/intelligence-panel";
import {
  QualificationBadge,
  ScorePill,
  VerificationBadge,
} from "@/components/shared/status-badge";
import { rejectionReasons } from "@/lib/labels";
import { useLeadStore } from "@/store/lead-store";
import type { Lead } from "@/types";

export function VerificationActions({
  lead,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
}: {
  lead: Lead;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
}) {
  const router = useRouter();
  const startReview = useLeadStore((s) => s.startReview);
  const updateChecklist = useLeadStore((s) => s.updateChecklist);
  const updateNotes = useLeadStore((s) => s.updateNotes);
  const approveLead = useLeadStore((s) => s.approveLead);
  const rejectLead = useLeadStore((s) => s.rejectLead);
  const markNeedsInfo = useLeadStore((s) => s.markNeedsInfo);
  const updateLeadDetails = useLeadStore((s) => s.updateLeadDetails);

  const [notes, setNotes] = useState(lead.verification.notes);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState<string>(rejectionReasons[0]);
  const [customReason, setCustomReason] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    companyDescription: lead.company.description,
    website: lead.company.website || "",
    jobTitle: lead.contact.jobTitle,
    email: lead.contact.email || "",
  });

  useEffect(() => {
    setNotes(lead.verification.notes);
    setEditForm({
      companyDescription: lead.company.description,
      website: lead.company.website || "",
      jobTitle: lead.contact.jobTitle,
      email: lead.contact.email || "",
    });
  }, [lead]);

  useEffect(() => {
    if (lead.verification.status === "pending_verification") {
      startReview(lead.id);
    }
  }, [lead.id, lead.verification.status, startReview]);

  const checkedCount = lead.verification.checklist.filter((c) => c.checked).length;
  const requiredUnchecked = lead.verification.checklist.filter((c) => c.required && !c.checked);

  return (
    <div className="flex h-full flex-col border-l border-zinc-200 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-3 py-2.5">
        <Button variant="ghost" size="sm" onClick={onPrev} disabled={!hasPrev}>
          <ChevronLeft className="h-4 w-4" /> Prev
        </Button>
        <VerificationBadge status={lead.verification.status} />
        <Button variant="ghost" size="sm" onClick={onNext} disabled={!hasNext}>
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="scrollbar-thin flex-1 space-y-4 overflow-y-auto p-3">
        <section className="rounded-xl border border-zinc-200 p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold text-zinc-900">ICP match</div>
            <div className="flex items-center gap-2">
              <ScorePill score={lead.qualification.score} />
              <QualificationBadge label={lead.qualification.label} />
            </div>
          </div>
          <div className="space-y-1.5">
            {lead.qualification.matchingCriteria.map((c) => (
              <div
                key={c.key}
                className="flex items-start justify-between gap-2 rounded-md bg-zinc-50 px-2 py-1.5 text-xs"
              >
                <div>
                  <div className="font-medium text-zinc-800">{c.label}</div>
                  <div className="text-zinc-500">{c.detail}</div>
                </div>
                <span
                  className={
                    c.matched
                      ? "font-medium text-emerald-700"
                      : "font-medium text-zinc-400"
                  }
                >
                  {c.matched ? "Match" : "Gap"}
                </span>
              </div>
            ))}
          </div>
          {lead.qualification.missingInformation.length > 0 && (
            <div className="mt-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Missing information
              </div>
              <ul className="mt-1 space-y-1 text-xs text-zinc-600">
                {lead.qualification.missingInformation.map((m) => (
                  <li key={m}>• {m}</li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="rounded-xl border border-zinc-200 p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold text-zinc-900">Verification checklist</div>
            <div className="text-xs text-zinc-400">
              {checkedCount}/{lead.verification.checklist.length}
            </div>
          </div>
          <div className="space-y-2">
            {lead.verification.checklist.map((item) => (
              <label key={item.id} className="flex items-start gap-2 text-sm text-zinc-700">
                <Checkbox
                  checked={item.checked}
                  onCheckedChange={(v) => updateChecklist(lead.id, item.id, !!v)}
                  className="mt-0.5"
                />
                <span>
                  {item.label}
                  {item.required && <span className="ml-1 text-[10px] text-zinc-400">required</span>}
                </span>
              </label>
            ))}
          </div>
        </section>

        <IntelligencePanel lead={lead} />

        <section className="rounded-xl border border-zinc-200 p-3">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-sm font-semibold text-zinc-900">Notes</div>
            <Button variant="ghost" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit details
            </Button>
          </div>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add verification notes…"
          />
          <Button
            className="mt-2"
            variant="secondary"
            size="sm"
            onClick={() => updateNotes(lead.id, notes)}
          >
            Save notes
          </Button>
        </section>
      </div>

      <div className="space-y-2 border-t border-zinc-200 p-3">
        {requiredUnchecked.length > 0 && (
          <div className="text-[11px] text-amber-700">
            Complete required checklist items before approving ({requiredUnchecked.length} remaining).
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="success"
            onClick={() => {
              approveLead(lead.id);
              router.push("/outreach");
            }}
            disabled={requiredUnchecked.length > 0}
          >
            <CheckCircle2 className="h-4 w-4" /> Approve
          </Button>
          <Button variant="destructive" onClick={() => setRejectOpen(true)}>
            <XCircle className="h-4 w-4" /> Reject
          </Button>
        </div>
        <Button variant="outline" className="w-full" onClick={() => markNeedsInfo(lead.id)}>
          <CircleHelp className="h-4 w-4" /> Needs more research
        </Button>
      </div>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject lead</DialogTitle>
            <DialogDescription>
              Preserve the record with a rejection reason for future reference.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <select
              className="h-9 w-full rounded-md border border-zinc-200 bg-white px-2 text-sm"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            >
              {rejectionReasons.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
            {rejectReason === "Other" && (
              <Input
                placeholder="Enter custom reason"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
              />
            )}
            <Button
              variant="destructive"
              className="w-full"
              onClick={() => {
                const reason = rejectReason === "Other" ? customReason || "Other" : rejectReason;
                rejectLead(lead.id, reason);
                setRejectOpen(false);
                onNext();
              }}
            >
              Confirm rejection
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit lead details</DialogTitle>
            <DialogDescription>Updates sync across Qualified Leads and Outreach.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-500">Company description</label>
              <Textarea
                value={editForm.companyDescription}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, companyDescription: e.target.value }))
                }
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-500">Website</label>
              <Input
                value={editForm.website}
                onChange={(e) => setEditForm((f) => ({ ...f, website: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-500">Job title</label>
              <Input
                value={editForm.jobTitle}
                onChange={(e) => setEditForm((f) => ({ ...f, jobTitle: e.target.value }))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-500">Email</label>
              <Input
                value={editForm.email}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <Button
              className="w-full"
              onClick={() => {
                updateLeadDetails(lead.id, editForm);
                setEditOpen(false);
              }}
            >
              Save changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
