"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  ClipboardCopy,
  ExternalLink,
  Eye,
  Loader2,
  Mail,
  RefreshCw,
  Save,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { Textarea } from "@/components/ui/textarea";
import { OutreachBadge } from "@/components/shared/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildSuggestedDraft,
  emailTemplates,
  regenerateDraftWithAi,
} from "@/services/outreach/draft-service";
import { copyToClipboard, formatDateTime } from "@/lib/utils";
import { useOutreachStore } from "@/store/outreach-store";
import { useSettingsStore } from "@/store/settings-store";
import type { Lead } from "@/types";

export function EmailComposer({
  lead,
  canChangeContact = false,
}: {
  lead: Lead;
  canChangeContact?: boolean;
}) {
  const saveDraft = useOutreachStore((s) => s.saveDraft);
  const markOutreachSent = useOutreachStore((s) => s.markOutreachSent);
  const recordResponse = useOutreachStore((s) => s.recordResponse);
  const scheduleFollowUp = useOutreachStore((s) => s.scheduleFollowUp);
  const completeFollowUp = useOutreachStore((s) => s.completeFollowUp);
  const setOutreachStatus = useOutreachStore((s) => s.setOutreachStatus);
  const cadenceDays = useSettingsStore((s) => s.followUpCadenceDays);
  const linkedInEnabled = useSettingsStore((s) => s.channels.linkedin.enabled);

  // `lead.contact` is already the confirmed primary contact (the parent overlays it). A draft saved for a
  // different contact is ignored so the greeting and recipient always match the person you will contact.
  const draft =
    lead.draft && [lead.contact.email, lead.contact.fullName].includes(lead.draft.recipient)
      ? lead.draft
      : undefined;
  const suggested = buildSuggestedDraft(lead, draft?.templateId);
  const [subject, setSubject] = useState(draft?.subject || suggested.subject);
  const [body, setBody] = useState(draft?.body || suggested.body);
  const [recipient, setRecipient] = useState(draft?.recipient || suggested.recipient);
  const [templateId, setTemplateId] = useState(draft?.templateId || suggested.templateId || "tpl_growth_gap");
  const [copied, setCopied] = useState<"email" | "contact" | null>(null);
  const [followUpDate, setFollowUpDate] = useState(
    lead.outreach?.followUpDate?.slice(0, 10) || ""
  );
  const [followUpNotes, setFollowUpNotes] = useState(lead.outreach?.followUpNotes || "");
  const [responseNotes, setResponseNotes] = useState("");
  const [preview, setPreview] = useState(false);
  const [regenIndex, setRegenIndex] = useState(0);
  const [regenerating, setRegenerating] = useState(false);
  const [draftSaved, setDraftSaved] = useState(false);

  function applyTemplate(id: string) {
    const draft = buildSuggestedDraft(lead, id);
    setTemplateId(id);
    setSubject(draft.subject);
    setBody(draft.body);
    setDraftSaved(false);
  }

  function handleSaveDraft() {
    saveDraft(lead.id, {
      recipient,
      subject,
      body,
      openingLine: suggested.openingLine,
      valueProposition: suggested.valueProposition,
      callToAction: suggested.callToAction,
      templateId,
    });
    setDraftSaved(true);
    setTimeout(() => setDraftSaved(false), 1600);
  }

  function handleRegenerateWithAi() {
    setRegenerating(true);
    setPreview(false);
    // Simulated AI refine — keeps context, restructures the draft
    window.setTimeout(() => {
      const nextIndex = regenIndex + 1;
      const refined = regenerateDraftWithAi(
        lead,
        { subject, body, templateId },
        nextIndex
      );
      setSubject(refined.subject);
      setBody(refined.body);
      setRegenIndex(nextIndex);
      setRegenerating(false);
      setDraftSaved(false);
    }, 650);
  }

  async function copyEmail() {
    await copyToClipboard(`To: ${recipient}\nSubject: ${subject}\n\n${body}`);
    setCopied("email");
    setTimeout(() => setCopied(null), 1500);
  }

  async function copyContact() {
    await copyToClipboard(
      [
        lead.contact.fullName,
        lead.contact.jobTitle,
        lead.contact.email || "",
        lead.contact.linkedInUrl || "",
        lead.company.website || "",
      ]
        .filter(Boolean)
        .join("\n")
    );
    setCopied("contact");
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Opaque canvas wrapper so scrolled content never shows behind the sticky lead bar */}
      <div className="sticky top-0 z-20 -mb-3 bg-[var(--background)] pb-3">
        <div className="bento-tile flex flex-wrap items-center justify-between gap-3 border-teal-200 bg-teal-50 px-5 py-3 shadow-[0_8px_24px_rgba(15,118,110,0.10)]">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-700">
              Preparing outreach for
            </div>
            <div className="text-lg font-semibold leading-tight text-teal-950">
              {lead.company.name}
            </div>
            <div className="text-xs text-teal-900/70">
              {lead.contact.fullName} · {lead.contact.jobTitle}
              {lead.contact.email ? ` · ${lead.contact.email}` : " · LinkedIn only"}
              {canChangeContact && (
                <>
                  {" · "}
                  <Link
                    href={`/qualified?lead=${lead.id}`}
                    className="font-medium underline underline-offset-2 hover:text-teal-950"
                  >
                    Change contact
                  </Link>
                </>
              )}
            </div>
          </div>
          <OutreachBadge status={lead.outreachStatus} />
        </div>
      </div>

      <div className="bento-tile border-teal-200 p-5 shadow-[0_8px_24px_rgba(15,118,110,0.10)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-700">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-900">Personalized outreach draft</h3>
              <p className="text-xs text-zinc-500">
                AI suggests — you edit, copy, and send manually. No autonomous sending.
              </p>
            </div>
          </div>
          <SelectMenu
            value={templateId}
            onChange={applyTemplate}
            size="sm"
            align="right"
            className="w-[200px]"
            options={emailTemplates.map((t) => ({ value: t.id, label: t.name }))}
          />
        </div>

        <div className="mb-3 grid gap-2 rounded-lg border border-teal-100 bg-teal-50/50 p-3 text-xs text-teal-900">
          <div className="flex items-center gap-1.5 font-semibold">
            <Sparkles className="h-3.5 w-3.5" /> Suggestion context
          </div>
          <div>
            <span className="font-medium">Opening:</span> {suggested.openingLine}
          </div>
          <div>
            <span className="font-medium">Observation:</span>{" "}
            {lead.intelligence.insights.find((i) => i.category === "marketing_opportunity")
              ?.summary || lead.company.description}
          </div>
          <div>
            <span className="font-medium">Value prop:</span> {suggested.valueProposition}
          </div>
          <div>
            <span className="font-medium">CTA:</span> {suggested.callToAction}
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Recipient</label>
            <Input value={recipient} onChange={(e) => setRecipient(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Subject</label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs text-zinc-500">Email body</label>
            <Textarea
              className="min-h-[300px] text-[15px] leading-relaxed"
              value={body}
              onChange={(e) => {
                setBody(e.target.value);
                setDraftSaved(false);
              }}
              disabled={regenerating}
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" onClick={handleSaveDraft} disabled={regenerating}>
                  {draftSaved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                  {draftSaved ? "Draft saved" : "Draft"}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={handleRegenerateWithAi}
                  disabled={regenerating}
                  title="Regenerates structure and wording — keeps the same lead context."
                >
                  {regenerating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {regenerating ? "Regenerating…" : "Regenerate with AI"}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={copyEmail}>
                  {copied === "email" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <ClipboardCopy className="h-3.5 w-3.5" />
                  )}
                  {copied === "email" ? "Copied" : "Copy email"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setPreview(true)}>
                  <Eye className="h-3.5 w-3.5" /> Preview
                </Button>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-zinc-400">
              Regenerate with AI refreshes structure and wording while keeping the same lead context.
            </p>
          </div>
        </div>
      </div>

      <div className="bento-tile p-4">
        <h3 className="text-base font-semibold text-zinc-900">Manual outreach actions</h3>
        <p className="mt-1 text-xs text-zinc-500">
          LinkedIn and email sending stay outside this POC. Use links and copy actions instead.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={copyContact}>
            {copied === "contact" ? <Check className="h-3.5 w-3.5" /> : <ClipboardCopy className="h-3.5 w-3.5" />}
            Copy contact
          </Button>
          {lead.company.website && (
            <Button size="sm" variant="outline" asChild>
              <a href={lead.company.website} target="_blank" rel="noreferrer">
                Open website <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          )}
          {lead.contact.linkedInUrl && linkedInEnabled && (
            <Button size="sm" variant="outline" asChild>
              <a href={lead.contact.linkedInUrl} target="_blank" rel="noreferrer">
                Open LinkedIn <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          )}
          <Button
            size="sm"
            variant="success"
            onClick={() =>
              markOutreachSent(lead.id, "Copied draft and sent manually outside the platform.")
            }
          >
            Mark outreach as sent
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setOutreachStatus(lead.id, "not_interested")}
          >
            Mark not interested
          </Button>
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="bento-tile p-4">
          <h3 className="text-base font-semibold text-zinc-900">Follow-up</h3>
          <div className="mt-3 space-y-2">
            {cadenceDays.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500">
                Quick pick:
                {cadenceDays.map((d) => (
                  <button
                    key={d}
                    type="button"
                    className="cursor-pointer rounded-full border border-zinc-200 px-2 py-0.5 font-medium text-zinc-700 transition-colors hover:border-teal-300 hover:bg-teal-50"
                    onClick={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + d);
                      setFollowUpDate(date.toISOString().slice(0, 10));
                    }}
                  >
                    +{d}d
                  </button>
                ))}
              </div>
            )}
            <Input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
            />
            <Textarea
              placeholder="Follow-up notes"
              value={followUpNotes}
              onChange={(e) => setFollowUpNotes(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={!followUpDate}
                onClick={() => scheduleFollowUp(lead.id, followUpDate, followUpNotes)}
              >
                Schedule follow-up
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!lead.outreach?.followUpDate}
                onClick={() => completeFollowUp(lead.id)}
              >
                Mark completed
              </Button>
            </div>
          </div>
        </div>

        <div className="bento-tile p-4">
          <h3 className="text-base font-semibold text-zinc-900">Record response</h3>
          <div className="mt-3 space-y-2">
            <Textarea
              placeholder="What did they say?"
              value={responseNotes}
              onChange={(e) => setResponseNotes(e.target.value)}
            />
            <Button
              size="sm"
              disabled={!responseNotes.trim()}
              onClick={() => {
                recordResponse(lead.id, responseNotes.trim());
                setResponseNotes("");
              }}
            >
              Save response
            </Button>
          </div>
        </div>
      </div>

      <div className="bento-tile p-4">
        <h3 className="text-base font-semibold text-zinc-900">Activity history</h3>
        <ul className="mt-3 space-y-2">
          {lead.activities.slice(0, 8).map((activity) => (
            <li
              key={activity.id}
              className="flex items-start justify-between gap-3 rounded-lg border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm"
            >
              <span className="text-zinc-700">{activity.description}</span>
              {/* Timezone can differ between server and browser, so skip the hydration text check here. */}
              <span className="shrink-0 text-[11px] text-zinc-400" suppressHydrationWarning>
                {formatDateTime(activity.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Email preview</DialogTitle>
            <DialogDescription>
              Review the full email and edit it here — changes sync with the composer.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-500">To</label>
              <Input
                value={recipient}
                onChange={(e) => {
                  setRecipient(e.target.value);
                  setDraftSaved(false);
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-500">Subject</label>
              <Input
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setDraftSaved(false);
                }}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-500">Email body</label>
              <Textarea
                className="scrollbar-thin h-[min(46vh,360px)] resize-none leading-relaxed"
                value={body}
                onChange={(e) => {
                  setBody(e.target.value);
                  setDraftSaved(false);
                }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
            <Button size="sm" variant="secondary" onClick={copyEmail}>
              {copied === "email" ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <ClipboardCopy className="h-3.5 w-3.5" />
              )}
              {copied === "email" ? "Copied" : "Copy email"}
            </Button>
            <Button size="sm" variant="outline" onClick={handleSaveDraft}>
              {draftSaved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
              {draftSaved ? "Draft saved" : "Save draft"}
            </Button>
            <Button size="sm" onClick={() => setPreview(false)}>
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
