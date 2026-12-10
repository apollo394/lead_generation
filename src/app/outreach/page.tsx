"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BellRing,
  FilePenLine,
  MailCheck,
  MessageSquareReply,
  Send,
  type LucideIcon,
} from "lucide-react";
import { EmailComposer } from "@/components/outreach/email-composer";
import { CountPill, PageHeader } from "@/components/shared/page-header";
import { OutreachBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { candidateToContact, isInOutreach } from "@/lib/lead-utils";
import { formatDate } from "@/lib/utils";
import { useContactStore } from "@/store/contact-store";
import { useLeadStore } from "@/store/lead-store";
import type { Lead } from "@/types";

/** When the lead was handed to Outreach (0 when it has no such activity). Newest moves are listed first. */
function movedAt(lead: Lead): number {
  const a = lead.activities.find((x) => x.type === "moved_to_outreach");
  return a ? new Date(a.createdAt).getTime() : 0;
}

function OutreachWorkspace() {
  const searchParams = useSearchParams();
  const leads = useLeadStore((s) => s.leads);
  const candidatesByLead = useContactStore((s) => s.candidatesByLead);
  const primaryByLead = useContactStore((s) => s.primaryByLead);
  const [selectedId, setSelectedId] = useState<string | undefined>(
    searchParams.get("lead") ?? undefined,
  );
  const [query, setQuery] = useState("");

  /** Lead with its confirmed primary contact overlaid; the composer and drafts read `lead.contact`. */
  const withPrimary = useMemo(() => {
    const map = new Map<string, { lead: Lead; hasPrimary: boolean }>();
    for (const lead of leads) {
      if (!isInOutreach(lead)) continue;
      const primary = (candidatesByLead[lead.id] ?? []).find(
        (c) => c.id === primaryByLead[lead.id],
      );
      map.set(lead.id, {
        lead: primary
          ? { ...lead, contact: candidateToContact(primary) }
          : lead,
        hasPrimary: Boolean(primary),
      });
    }
    return map;
  }, [leads, candidatesByLead, primaryByLead]);

  const outreachLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Array.from(withPrimary.values())
      .map((v) => v.lead)
      .filter((l) => {
        if (!q) return true;
        return (
          l.company.name.toLowerCase().includes(q) ||
          l.contact.fullName.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          movedAt(b) - movedAt(a) ||
          a.company.name.localeCompare(b.company.name),
      );
  }, [withPrimary, query]);

  const all = Array.from(withPrimary.values()).map((v) => v.lead);
  const selected =
    outreachLeads.find((l) => l.id === selectedId) ?? outreachLeads[0];
  const selectedMeta = selected ? withPrimary.get(selected.id) : undefined;

  const kpis = {
    ready: all.filter((l) => l.status === "contact_identified").length,
    drafts: all.filter(
      (l) => l.status === "outreach_draft_ready" || Boolean(l.draft),
    ).length,
    contacted: all.filter((l) =>
      [
        "outreach_contacted",
        "outreach_follow_up",
        "outreach_responded",
      ].includes(l.status),
    ).length,
    followUps: all.filter(
      (l) =>
        l.status === "outreach_follow_up" && !l.outreach?.followUpCompleted,
    ).length,
    responses: all.filter((l) => l.status === "outreach_responded").length,
  };

  return (
    <div className="scrollbar-none flex h-full min-w-0 flex-col gap-3 overflow-y-auto overflow-x-hidden">
      <PageHeader
        title="Outreach Workspace"
        description="Prepare personalized drafts for each primary contact. Copy, open LinkedIn manually, and track follow-ups. The platform never sends anything on its own."
        aside={
          <CountPill>
            <span className="font-semibold text-zinc-900">{all.length}</span> in
            outreach
          </CountPill>
        }
      />

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Kpi
          label="Ready for outreach"
          hint="Contact confirmed, no draft yet"
          value={kpis.ready}
          icon={Send}
          iconWrap="bg-indigo-50 border-indigo-100 text-indigo-600"
        />
        <Kpi
          label="Drafts prepared"
          hint="Saved email drafts"
          value={kpis.drafts}
          icon={FilePenLine}
          iconWrap="bg-sky-50 border-sky-100 text-sky-600"
        />
        <Kpi
          label="Outreach completed"
          hint="Manually contacted"
          value={kpis.contacted}
          icon={MailCheck}
          iconWrap="bg-teal-50 border-teal-100 text-teal-700"
        />
        <Kpi
          label="Follow-ups due"
          hint="Needs your attention"
          value={kpis.followUps}
          icon={BellRing}
          iconWrap="bg-amber-50 border-amber-100 text-amber-600"
        />
        <Kpi
          label="Responses recorded"
          hint="Replies logged"
          value={kpis.responses}
          icon={MessageSquareReply}
          iconWrap="bg-emerald-50 border-emerald-100 text-emerald-600"
        />
      </div>

      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="bento-tile flex min-h-[320px] min-w-0 flex-col overflow-hidden xl:max-h-[calc(100vh-1.5rem)] xl:sticky xl:top-0">
          <div className="shrink-0 border-b border-zinc-200 px-4 py-3">
            <Input
              placeholder="Search leads in outreach…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Company</th>
                  <th className="px-3 py-2.5 font-medium">Primary contact</th>
                  <th className="px-3 py-2.5 font-medium">Outreach</th>
                  <th className="px-3 py-2.5 font-medium">Next follow-up</th>
                  <th className="px-3 py-2.5 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {outreachLeads.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-10 text-center text-sm text-zinc-500"
                    >
                      Nothing in outreach yet. Confirm a primary contact in{" "}
                      <Link
                        href="/qualified"
                        className="font-medium text-teal-700 hover:underline"
                      >
                        Qualified Leads
                      </Link>{" "}
                      and move the lead here.
                    </td>
                  </tr>
                ) : (
                  outreachLeads.map((lead) => {
                    const active = selected?.id === lead.id;
                    const hasPrimary = withPrimary.get(lead.id)?.hasPrimary;
                    return (
                      <tr
                        key={lead.id}
                        className={`border-b border-zinc-100 ${active ? "bg-zinc-50" : "hover:bg-zinc-50/70"}`}
                      >
                        <td className="px-3 py-3">
                          <div className="font-medium text-zinc-900">
                            {lead.company.name}
                          </div>
                          <div className="text-xs text-zinc-500">
                            {lead.company.industry}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div>{lead.contact.fullName}</div>
                          <div className="break-all text-xs text-zinc-500">
                            {hasPrimary === false ? (
                              <span className="text-amber-700">
                                No primary contact
                              </span>
                            ) : (
                              lead.contact.email || "LinkedIn only"
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <OutreachBadge status={lead.outreachStatus} />
                          {lead.outreach?.contactedAt && (
                            <div className="mt-1 text-[11px] text-zinc-400">
                              Last: {formatDate(lead.outreach.contactedAt)}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs text-zinc-600">
                          {lead.outreach?.followUpDate
                            ? formatDate(lead.outreach.followUpDate)
                            : "—"}
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Button
                            size="sm"
                            variant={active ? "default" : "outline"}
                            onClick={() => setSelectedId(lead.id)}
                          >
                            Open
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="min-w-0">
          {selected ? (
            <>
              {selectedMeta?.hasPrimary === false && (
                <div className="bento-tile mb-3 border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  This lead has no primary contact.{" "}
                  <Link
                    href={`/qualified?lead=${selected.id}`}
                    className="font-medium underline underline-offset-2"
                  >
                    Choose one in Qualified Leads
                  </Link>{" "}
                  before preparing an email.
                </div>
              )}
              <EmailComposer
                key={`${selected.id}:${selected.contact.id}`}
                lead={selected}
                canChangeContact={selected.status === "contact_identified"}
              />
            </>
          ) : (
            <div className="bento-tile border-dashed px-6 py-16 text-center text-sm text-zinc-500">
              Select a lead to prepare outreach for its primary contact.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OutreachPage() {
  return (
    <Suspense
      fallback={
        <div className="bento-tile flex h-full items-center justify-center text-sm text-zinc-500">
          Loading outreach workspace…
        </div>
      }
    >
      <OutreachWorkspace />
    </Suspense>
  );
}

function Kpi({
  label,
  hint,
  value,
  icon: Icon,
  iconWrap,
}: {
  label: string;
  hint: string;
  value: number;
  icon: LucideIcon;
  iconWrap: string;
}) {
  return (
    <div className="bento-tile min-w-0 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className="truncate text-sm font-medium text-zinc-600"
            title={label}
          >
            {label}
          </div>
          <div className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-zinc-900">
            {value}
          </div>
          <div className="mt-1.5 truncate text-xs text-zinc-500" title={hint}>
            {hint}
          </div>
        </div>
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${iconWrap}`}
        >
          <Icon className="h-6 w-6" strokeWidth={2} />
        </div>
      </div>
    </div>
  );
}
