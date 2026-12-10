"use client";

import { useMemo, useState } from "react";
import {
  BellRing,
  FilePenLine,
  MailCheck,
  MessageSquareReply,
  Send,
  type LucideIcon,
} from "lucide-react";
import { EmailComposer } from "@/components/outreach/email-composer";
import { OutreachBadge, VerificationBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/utils";
import { useLeadStore } from "@/store/lead-store";

export default function OutreachPage() {
  const leads = useLeadStore((s) => s.leads);
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [query, setQuery] = useState("");

  const verified = useMemo(
    () =>
      leads
        .filter((l) => l.verification.status === "verified")
        .filter((l) => {
          const q = query.toLowerCase();
          if (!q) return true;
          return (
            l.company.name.toLowerCase().includes(q) ||
            l.contact.fullName.toLowerCase().includes(q)
          );
        })
        .sort((a, b) => a.company.name.localeCompare(b.company.name)),
    [leads, query]
  );

  const selected = verified.find((l) => l.id === selectedId) || verified[0];

  const kpis = {
    ready: verified.filter((l) =>
      ["not_contacted", "draft_ready"].includes(l.outreachStatus)
    ).length,
    drafts: verified.filter((l) => l.outreachStatus === "draft_ready" || l.draft).length,
    contacted: verified.filter((l) =>
      ["contacted", "follow_up_required", "responded"].includes(l.outreachStatus)
    ).length,
    followUps: verified.filter(
      (l) => l.outreachStatus === "follow_up_required" && !l.outreach?.followUpCompleted
    ).length,
    responses: verified.filter((l) => l.outreachStatus === "responded").length,
  };

  return (
    <div className="scrollbar-none flex h-full flex-col gap-3 overflow-y-auto">
      <header className="bento-tile shrink-0 px-5 py-4">
        <div className="text-sm font-medium uppercase tracking-[0.08em] text-teal-700">
          Step 3 · Human-controlled outreach
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1">
          <h1 className="text-4xl font-semibold tracking-tight text-zinc-900">
            Outreach Workspace
          </h1>
          <p className="min-w-[260px] max-w-2xl flex-1 text-base leading-snug text-zinc-500">
            Prepare personalized drafts from verified intelligence. Copy, open LinkedIn manually,
            and track follow-ups — the platform never sends emails on its own.
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        <Kpi
          label="Ready for outreach"
          hint="Verified, not yet contacted"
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

      <div className="sticky top-0 z-10 grid min-h-0 flex-1 grid-cols-1 gap-3 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="bento-tile flex min-h-0 flex-col overflow-hidden">
          <div className="shrink-0 border-b border-zinc-200 px-4 py-3">
            <Input
              placeholder="Search verified leads…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Company</th>
                  <th className="px-3 py-2.5 font-medium">Contact</th>
                  <th className="px-3 py-2.5 font-medium">Outreach</th>
                  <th className="px-3 py-2.5 font-medium">Next follow-up</th>
                  <th className="px-3 py-2.5 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {verified.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-sm text-zinc-500">
                      No verified leads yet. Approve prospects in Lead Verification first.
                    </td>
                  </tr>
                ) : (
                  verified.map((lead) => {
                    const active = selected?.id === lead.id;
                    return (
                      <tr
                        key={lead.id}
                        className={`border-b border-zinc-100 ${active ? "bg-zinc-50" : "hover:bg-zinc-50/70"}`}
                      >
                        <td className="px-3 py-3">
                          <div className="font-medium text-zinc-900">{lead.company.name}</div>
                          <div className="mt-1">
                            <VerificationBadge status={lead.verification.status} />
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div>{lead.contact.fullName}</div>
                          <div className="break-all text-xs text-zinc-500">
                            {lead.contact.email || "No email"}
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

        <div className="scrollbar-none min-h-0 overflow-y-auto">
          {selected ? (
            <EmailComposer lead={selected} />
          ) : (
            <div className="bento-tile border-dashed px-6 py-16 text-center text-sm text-zinc-500">
              Select a verified lead to prepare outreach.
            </div>
          )}
        </div>
      </div>
    </div>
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
    <div className="bento-tile p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-medium text-zinc-600">{label}</div>
          <div className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums text-zinc-900">
            {value}
          </div>
          <div className="mt-1.5 text-xs text-zinc-500">{hint}</div>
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
