"use client";

import { Button } from "@/components/ui/button";
import { useIcpStore } from "@/store/icp-store";
import { useLeadStore } from "@/store/lead-store";
import { resetAllDemoData } from "@/store/reset";

const integrations = [
  {
    name: "PhantomBuster",
    type: "Lead discovery",
    status: "Planned",
    note: "Optional LinkedIn-adjacent workflows. Not the only source.",
  },
  {
    name: "Apollo",
    type: "Lead discovery",
    status: "Planned",
    note: "Contact and company enrichment provider.",
  },
  {
    name: "Google Business Profiles",
    type: "Lead discovery",
    status: "Mocked",
    note: "Local business discovery and review signals.",
  },
  {
    name: "Hunter",
    type: "Enrichment",
    status: "Planned",
    note: "Email discovery for verified contacts.",
  },
  {
    name: "AI research assistant",
    type: "Intelligence",
    status: "Mocked",
    note: "Suggests insights and drafts. Never sends autonomously.",
  },
  {
    name: "Email provider",
    type: "Outreach",
    status: "Not connected",
    note: "Future human-approved sending only. Disabled in this POC.",
  },
];

export default function SettingsPage() {
  const icpProfiles = useIcpStore((s) => s.profiles);
  const leads = useLeadStore((s) => s.leads);

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden">
      <header className="shrink-0 border-b border-zinc-200 px-1 pb-4 pt-1">
        <h1 className="text-xl font-semibold tracking-tight text-teal-700">
          Settings & Integrations
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          Provider-agnostic architecture. Mock adapters today, real services later.
        </p>
      </header>

      <div className="scrollbar-none flex-1 space-y-3 overflow-y-auto">
        <section className="bento-tile p-5">
          <h2 className="text-sm font-semibold text-zinc-900">Sample data controls</h2>
          <p className="mt-1 text-sm text-zinc-500">
            Lead state persists in localStorage across refreshes. Reset to restore the sample
            dataset ({leads.length} leads, {icpProfiles.length} ICP profiles).
          </p>
          <Button className="mt-4" variant="outline" onClick={resetAllDemoData}>
            Reset sample data
          </Button>
        </section>

        <section className="bento-tile p-5">
          <h2 className="text-sm font-semibold text-zinc-900">Product rules</h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>• AI may research and draft. Humans approve and send.</li>
            <li>• LinkedIn outreach remains manual via profile links.</li>
            <li>• PhantomBuster is one possible source — never the only one.</li>
            <li>• Quality and relevance beat raw lead volume.</li>
          </ul>
        </section>

        <section className="bento-tile p-5">
          <h2 className="text-sm font-semibold text-zinc-900">Integrations roadmap</h2>
          <div className="mt-4 divide-y divide-zinc-100">
            {integrations.map((item) => (
              <div key={item.name} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div>
                  <div className="font-medium text-zinc-900">{item.name}</div>
                  <div className="text-xs text-zinc-500">
                    {item.type} · {item.note}
                  </div>
                </div>
                <span className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium text-zinc-600">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="bento-tile p-5">
          <h2 className="text-sm font-semibold text-zinc-900">Saved ICP profiles</h2>
          <div className="mt-3 space-y-2">
            {icpProfiles.map((profile) => (
              <div
                key={profile.id}
                className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2"
              >
                <div className="text-sm font-medium text-zinc-900">{profile.name}</div>
                <div className="text-xs text-zinc-500">
                  {profile.sections.length} sections ·{" "}
                  {profile.sections.reduce((n, s) => n + s.filters.length, 0)} filters
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
