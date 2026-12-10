"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ContactDialog, type ContactFormValues } from "@/components/qualified/contact-dialog";
import { ContactStatusBadge } from "@/components/qualified/qualified-table";
import {
  explainCandidate,
  icpJobTitles,
  isEligiblePrimary,
  rankCandidates,
  suggestedCandidate,
} from "@/services/contacts/contact-utils";
import { ContactDiscoveryService } from "@/services/contacts/contact-discovery-service";
import { cn } from "@/lib/utils";
import { useContactStore } from "@/store/contact-store";
import { useIcpStore } from "@/store/icp-store";
import { useLeadStore } from "@/store/lead-store";
import { useToastStore } from "@/store/toast-store";
import type { ContactCandidate, EmailVerificationState, Lead } from "@/types";

const EMPTY: ContactCandidate[] = [];

const emailStateStyles: Record<EmailVerificationState, string> = {
  verified: "bg-emerald-50 text-emerald-700",
  unverified: "bg-amber-50 text-amber-800",
  unknown: "bg-zinc-100 text-zinc-600",
};
const emailStateLabels: Record<EmailVerificationState, string> = {
  verified: "Email verified",
  unverified: "Email unverified",
  unknown: "No email",
};

/** Contact workspace for one qualified lead. Parent keys this by lead id so local state resets per lead. */
export function ContactPanel({ lead, inOutreach }: { lead: Lead; inOutreach: boolean }) {
  const candidates = useContactStore((s) => s.candidatesByLead[lead.id]) ?? EMPTY;
  const primaryId = useContactStore((s) => s.primaryByLead[lead.id]);
  const addCandidates = useContactStore((s) => s.addCandidates);
  const addCandidate = useContactStore((s) => s.addCandidate);
  const updateCandidate = useContactStore((s) => s.updateCandidate);
  const removeCandidate = useContactStore((s) => s.removeCandidate);
  const setPrimary = useContactStore((s) => s.setPrimary);
  const clearPrimary = useContactStore((s) => s.clearPrimary);
  const moveToOutreach = useLeadStore((s) => s.moveToOutreach);
  const profiles = useIcpStore((s) => s.profiles);
  const activeIcpId = useIcpStore((s) => s.activeIcpId);
  const pushToast = useToastStore((s) => s.push);

  const [finding, setFinding] = useState(false);
  const [message, setMessage] = useState<{ tone: "error" | "info"; text: string } | null>(null);
  const [dialog, setDialog] = useState<{ candidate?: ContactCandidate } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<ContactCandidate | null>(null);

  const icpTitles = useMemo(
    () => icpJobTitles(profiles.find((p) => p.id === activeIcpId)),
    [profiles, activeIcpId]
  );
  const ranked = useMemo(() => rankCandidates(candidates), [candidates]);
  const suggested = useMemo(() => suggestedCandidate(candidates), [candidates]);
  const primary = candidates.find((c) => c.id === primaryId);

  async function findContacts() {
    setFinding(true);
    setMessage(null);
    try {
      const found = await ContactDiscoveryService.find(lead.id);
      const before = candidates.length;
      addCandidates(lead.id, found);
      const added = useContactStore.getState().candidatesByLead[lead.id]?.length ?? before;
      setMessage({
        tone: "info",
        text:
          added > before
            ? `Found ${added - before} contact${added - before === 1 ? "" : "s"}. Review them and choose a primary contact yourself.`
            : "No new contacts found. Add one manually if you know who to reach.",
      });
    } catch {
      setMessage({ tone: "error", text: "Contact search failed. Nothing was added." });
    } finally {
      setFinding(false);
    }
  }

  function choosePrimary(c: ContactCandidate) {
    if (c.id === primaryId) return;
    if (!setPrimary(lead.id, c.id)) {
      setMessage({
        tone: "error",
        text: `${c.name} has no email. Add an email, or edit the contact and mark it as reachable through LinkedIn only.`,
      });
      return;
    }
    setMessage(null);
  }

  function saveContact(values: ContactFormValues) {
    if (dialog?.candidate) {
      updateCandidate(lead.id, dialog.candidate.id, {
        ...values,
        whyThisPerson: explainCandidate({ ...dialog.candidate, ...values }, icpTitles),
      });
    } else {
      // A manually added contact is never auto-selected as primary; the human still chooses.
      const draft = { ...values, leadId: lead.id };
      addCandidate({
        ...draft,
        whyThisPerson: explainCandidate({ ...draft, id: "", createdAt: "" }, icpTitles),
      });
    }
    setDialog(null);
  }

  function moveOn() {
    if (!primary) return;
    moveToOutreach(lead.id, primary.name);
    pushToast({
      title: `${lead.company.name} moved to Outreach`,
      description: `${primary.name} is the primary contact. Nothing has been sent.`,
      href: `/outreach?lead=${lead.id}`,
      hrefLabel: "Open in Outreach",
    });
  }

  return (
    <div className="bento-tile flex min-w-0 flex-col">
      <div className="border-b-2 border-teal-700! bg-teal-50 px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-xl font-bold tracking-tight text-teal-900">{lead.company.name}</div>
            <div className="truncate text-sm text-zinc-600">
              {lead.company.industry} · {[lead.company.location.city, lead.company.location.country].filter(Boolean).join(", ")}
            </div>
          </div>
          <ContactStatusBadge identified={Boolean(primary)} inOutreach={inOutreach} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => void findContacts()} disabled={finding}>
            {finding ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Search className="h-3.5 w-3.5" />}
            {finding ? "Searching…" : "Find contacts"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setDialog({})}>
            <Plus className="h-3.5 w-3.5" /> Add contact
          </Button>
        </div>
        {message && (
          <div
            className={cn(
              "mt-3 flex items-start gap-2 rounded-lg px-3 py-2 text-xs",
              message.tone === "error" ? "bg-rose-50 text-rose-800" : "bg-teal-50 text-teal-900"
            )}
            role="status"
          >
            {message.tone === "error" && <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}
      </div>

      <div className="space-y-2 p-3">
        {finding && candidates.length === 0 && (
          <div className="space-y-2" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-100" />
            ))}
          </div>
        )}
        {!finding && candidates.length === 0 && (
          <div className="rounded-xl border border-dashed border-zinc-200 px-4 py-8 text-center text-sm text-zinc-500">
            No contacts yet. Find contacts or add one manually, then choose who to reach.
          </div>
        )}

        <div role="radiogroup" aria-label="Primary contact" className="space-y-2">
          {ranked.map((c) => {
            const isPrimary = c.id === primaryId;
            const eligible = isEligiblePrimary(c);
            return (
              <div
                key={c.id}
                className={cn(
                  "rounded-xl border p-3 transition-colors",
                  isPrimary ? "border-teal-600 bg-teal-50/60 ring-1 ring-teal-600" : "border-zinc-200 bg-white"
                )}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isPrimary}
                    aria-label={`Set ${c.name} as primary contact`}
                    onClick={() => choosePrimary(c)}
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-colors",
                      isPrimary ? "border-teal-700" : "border-zinc-300 hover:border-teal-500"
                    )}
                  >
                    {isPrimary && <span className="h-2.5 w-2.5 rounded-full bg-teal-700" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-sm font-semibold text-zinc-900">{c.name}</span>
                      {isPrimary && (
                        <span className="rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          Primary
                        </span>
                      )}
                      {suggested?.id === c.id && (
                        <span className="inline-flex items-center gap-1 rounded bg-violet-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-700">
                          <Sparkles className="h-3 w-3" /> Suggested
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {c.title} · <span className="font-medium text-zinc-600">{c.role}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                      {c.email ? (
                        <span className="inline-flex min-w-0 items-center gap-1 text-zinc-700">
                          <Mail className="h-3 w-3 shrink-0 text-zinc-400" />
                          <span className="truncate">{c.email}</span>
                        </span>
                      ) : null}
                      <span className={cn("rounded px-1.5 py-0.5 font-medium", emailStateStyles[c.emailState])}>
                        {emailStateLabels[c.emailState]}
                      </span>
                      {c.linkedinOnly && (
                        <span className="rounded bg-sky-50 px-1.5 py-0.5 font-medium text-sky-700">LinkedIn only</span>
                      )}
                      {c.linkedInUrl && (
                        <a
                          href={c.linkedInUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-teal-700 hover:underline"
                        >
                          LinkedIn <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="mt-1.5 text-[11px] text-zinc-400">
                      Source: <span className="capitalize">{c.source}</span> · Confidence {c.confidence}%
                    </div>
                    {c.whyThisPerson && <p className="mt-1 text-xs text-zinc-600">{c.whyThisPerson}</p>}
                    {!eligible && (
                      <p className="mt-1 text-xs text-amber-700">
                        Needs an email, or LinkedIn-only, before it can be primary.
                      </p>
                    )}
                    {c.notes && <p className="mt-1 text-xs italic text-zinc-500">{c.notes}</p>}
                  </div>
                  <div className="flex shrink-0 items-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      aria-label={`Edit ${c.name}`}
                      onClick={() => setDialog({ candidate: c })}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-zinc-500 hover:text-rose-600"
                      aria-label={`Remove ${c.name}`}
                      disabled={inOutreach && isPrimary}
                      title={
                        inOutreach && isPrimary
                          ? "Choose another primary contact before removing this one"
                          : undefined
                      }
                      onClick={() => setRemoveTarget(c)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="border-t border-zinc-200 p-4">
        {primary ? (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="text-zinc-600">
              Primary: <span className="font-medium text-zinc-900">{primary.name}</span>
            </span>
            {!inOutreach && (
              <button
                type="button"
                className="cursor-pointer text-xs text-zinc-500 underline underline-offset-2 hover:text-zinc-800"
                onClick={() => clearPrimary(lead.id)}
              >
                Clear selection
              </button>
            )}
          </div>
        ) : (
          <p className="mb-3 text-sm text-zinc-500">Choose a primary contact to continue.</p>
        )}
        {inOutreach ? (
          <Button className="w-full" variant="success" asChild>
            <Link href={`/outreach?lead=${lead.id}`}>
              Open in Outreach <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : (
          <Button className="w-full" variant="success" disabled={!primary} onClick={moveOn}>
            Move to outreach <ArrowRight className="h-4 w-4" />
          </Button>
        )}
        <p className="mt-2 text-center text-xs text-zinc-500">
          {inOutreach
            ? "This lead is already in Outreach. Changing the primary contact updates its drafts."
            : "Nothing is sent. You review and send every email yourself in Outreach."}
        </p>
      </div>

      {dialog && (
        <ContactDialog initial={dialog.candidate} onClose={() => setDialog(null)} onSave={saveContact} />
      )}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        onOpenChange={(open) => !open && setRemoveTarget(null)}
        title="Remove contact?"
        description={`${removeTarget?.name ?? "This contact"} will be removed from ${lead.company.name}.${
          removeTarget?.id === primaryId ? " They are the current primary contact, so you will need to choose another." : ""
        }`}
        confirmLabel="Remove"
        destructive
        onConfirm={() => removeTarget && removeCandidate(lead.id, removeTarget.id)}
      />
    </div>
  );
}
