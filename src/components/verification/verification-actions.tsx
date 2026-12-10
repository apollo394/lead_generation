"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Mic,
  Pencil,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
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
import { cn } from "@/lib/utils";
import { useLeadStore } from "@/store/lead-store";
import { useToastStore } from "@/store/toast-store";
import type { Lead } from "@/types";

export function VerificationActions({
  lead,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  layout = "sidebar",
}: {
  lead: Lead;
  onPrev: () => void;
  onNext: () => void;
  hasPrev: boolean;
  hasNext: boolean;
  layout?: "sidebar" | "stacked";
}) {
  const pushToast = useToastStore((s) => s.push);
  const startReview = useLeadStore((s) => s.startReview);
  const updateChecklist = useLeadStore((s) => s.updateChecklist);
  const updateNotes = useLeadStore((s) => s.updateNotes);
  const approveLead = useLeadStore((s) => s.approveLead);
  const rejectLead = useLeadStore((s) => s.rejectLead);
  const markNeedsInfo = useLeadStore((s) => s.markNeedsInfo);
  const updateLeadDetails = useLeadStore((s) => s.updateLeadDetails);

  const checklistRef = useRef<HTMLElement | null>(null);
  const [highlightRequired, setHighlightRequired] = useState(false);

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
    if (!highlightRequired) return;
    const timer = window.setTimeout(() => setHighlightRequired(false), 4000);
    return () => window.clearTimeout(timer);
  }, [highlightRequired]);

  const checkedCount = lead.verification.checklist.filter((c) => c.checked).length;
  const requiredUnchecked = lead.verification.checklist.filter((c) => c.required && !c.checked);
  const stacked = layout === "stacked";

  function jumpToRequiredChecklist() {
    setHighlightRequired(true);
    checklistRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  return (
    <div
      className={cn(
        "flex flex-col",
        stacked ? "gap-3" : "bento-tile h-full"
      )}
    >
      {stacked ? (
        /* Opaque canvas-coloured wrapper (incl. the gap above) + soft fade below, so scrolled content is hidden behind the title */
        <div className="sticky top-14 z-20 -mt-3 bg-[var(--background)] pt-3 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-gradient-to-b after:from-[var(--background)] after:to-transparent after:content-['']">
          <div className="bento-tile border-amber-200 bg-amber-50 px-5 py-3 shadow-[inset_4px_0_0_0_#d97706,0_8px_24px_rgba(217,119,6,0.10)]">
            <div className="pl-1 text-sm font-semibold uppercase tracking-[0.08em] text-amber-800">
              Manual verification
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 pl-1">
              <p className="text-sm text-amber-900/70">
                Confirm ICP fit, complete the checklist, and decide next steps for this lead.
              </p>
              <VerificationBadge status={lead.verification.status} />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 border-b border-zinc-200 px-3 py-2.5">
          <Button variant="ghost" size="sm" onClick={onPrev} disabled={!hasPrev}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <VerificationBadge status={lead.verification.status} />
          <Button variant="ghost" size="sm" onClick={onNext} disabled={!hasNext}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div
        className={cn(
          stacked
            ? "space-y-3"
            : "scrollbar-thin flex-1 space-y-4 overflow-y-auto p-3"
        )}
      >
        <div className={cn(stacked && "grid gap-3 xl:grid-cols-2")}>
          <section className="bento-tile p-4">
            <div className="mb-3 flex items-center justify-between">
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
                  className="flex items-start justify-between gap-2 rounded-md bg-zinc-50 px-2.5 py-2 text-xs"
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

          <section
            id="verification-checklist"
            ref={checklistRef}
            className={cn(
              "bento-tile p-4 transition-shadow duration-300",
              highlightRequired &&
                "border-amber-300 bg-amber-50/40 shadow-[0_0_0_3px_rgba(251,191,36,0.25)]"
            )}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-semibold text-zinc-900">Verification checklist</div>
              <div className="text-xs text-zinc-400">
                {checkedCount}/{lead.verification.checklist.length}
              </div>
            </div>
            <div className={cn("space-y-2", stacked && "sm:columns-2 sm:gap-x-6")}>
              {lead.verification.checklist.map((item) => {
                const needsAttention =
                  item.required && !item.checked && (highlightRequired || requiredUnchecked.length > 0);
                return (
                  <label
                    key={item.id}
                    className={cn(
                      "flex break-inside-avoid items-start gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
                      needsAttention
                        ? "bg-amber-50 text-amber-950 ring-1 ring-amber-200"
                        : "text-zinc-700"
                    )}
                  >
                    <Checkbox
                      checked={item.checked}
                      onCheckedChange={(v) => {
                        // Review starts when a human first works the checklist, not when a lead is merely viewed.
                        if (lead.verification.status === "pending_verification") startReview(lead.id);
                        updateChecklist(lead.id, item.id, !!v);
                      }}
                      className="mt-0.5"
                    />
                    <span>
                      {item.label}
                      {item.required && (
                        <span
                          className={cn(
                            "ml-1.5 rounded px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                            item.checked
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-100 text-amber-800"
                          )}
                        >
                          required
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        <IntelligencePanel lead={lead} />

        <section className="bento-tile p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-semibold text-zinc-900">Notes</div>
            <Button variant="ghost" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit details
            </Button>
          </div>
          <div className="relative">
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add verification notes…"
              className={cn("pr-12", stacked && "min-h-[100px]")}
            />
            <button
              type="button"
              className="absolute bottom-2.5 right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-500 shadow-sm transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
              aria-label="Dictate notes"
              title="Dictate notes"
            >
              <Mic className="h-4 w-4" />
            </button>
          </div>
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

      <div
        className={cn(
          "space-y-2",
          stacked
            ? "bento-tile sticky bottom-0 z-20 px-5 py-4"
            : "border-t border-zinc-200 p-3"
        )}
      >
        {requiredUnchecked.length > 0 && (
          <button
            type="button"
            onClick={jumpToRequiredChecklist}
            className={cn(
              "cursor-pointer text-[11px] text-amber-700 underline decoration-amber-300 underline-offset-2 transition-colors hover:text-amber-900 hover:decoration-amber-500",
              stacked ? "mx-auto block text-center" : "text-left"
            )}
          >
            Complete required checklist items before approving ({requiredUnchecked.length}{" "}
            remaining).
          </button>
        )}
        <div
          className={cn(
            stacked
              ? "flex flex-wrap justify-center"
              : "grid grid-cols-2 gap-2"
          )}
        >
          <div
            className={cn(
              stacked
                ? "inline-grid grid-cols-1 gap-2 sm:grid-cols-3"
                : "contents"
            )}
          >
            <Button
              variant="success"
              onClick={() => {
                approveLead(lead.id);
                pushToast({
                  title: `${lead.company.name} approved`,
                  description: "Moved to Qualified Leads. Next: find and choose a primary contact.",
                  href: `/qualified?lead=${lead.id}`,
                  hrefLabel: "Open in Qualified Leads",
                });
              }}
              disabled={requiredUnchecked.length > 0}
            >
              <CheckCircle2 className="h-4 w-4" /> Approve
            </Button>
            <Button variant="destructive" onClick={() => setRejectOpen(true)}>
              <XCircle className="h-4 w-4" /> Reject
            </Button>
            <Button
              variant="outline"
              className={stacked ? "" : "col-span-2"}
              onClick={() => markNeedsInfo(lead.id)}
            >
              <CircleHelp className="h-4 w-4" /> Needs more research
            </Button>
          </div>
        </div>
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
            <SelectMenu
              value={rejectReason}
              onChange={setRejectReason}
              className="w-full"
              options={rejectionReasons.map((reason) => ({
                value: reason,
                label: reason,
              }))}
            />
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
