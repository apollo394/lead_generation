"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Mail, MessageCircle, Phone, Plus, Share2, X, type LucideIcon } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import { DISCOVERY_PROVIDERS } from "@/services/discovery/discovery-service";
import { formatDate } from "@/lib/utils";
import { useIcpStore } from "@/store/icp-store";
import { useJobStore } from "@/store/job-store";
import { useLeadStore } from "@/store/lead-store";
import { resetAllDemoData } from "@/store/reset";
import {
  useSettingsStore,
  type ChannelId,
  type ReminderPreference,
} from "@/store/settings-store";
import type { DiscoveryProvider } from "@/types";

const CHANNELS: {
  id: ChannelId;
  label: string;
  icon: LucideIcon;
  note: string;
  comingSoon?: boolean;
}[] = [
  {
    id: "email",
    label: "Email",
    icon: Mail,
    note: "Drafts are prepared here. You copy and send them from your own mail client.",
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    icon: Share2,
    note: "Open the contact's profile and message them manually.",
  },
  {
    id: "phone",
    label: "Phone",
    icon: Phone,
    note: "Log calls you make yourself. No dialing from the platform.",
    comingSoon: true,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    icon: MessageCircle,
    note: "Track manual conversations. No automated messages.",
    comingSoon: true,
  },
];

const providerNotes: Record<DiscoveryProvider, string> = {
  apollo: "Company and contact search. Mock adapter in this POC.",
  hunter: "Email discovery and verification. Mock adapter in this POC.",
  google_business: "Local business discovery and review signals. Mock adapter.",
  phantombuster: "Optional LinkedIn-adjacent workflows. One source of many, never the only one.",
  public_directory: "Industry and association directories. Mock adapter.",
};

const integrations = [
  { name: "AI research assistant", type: "Intelligence", status: "Mocked", note: "Suggests insights and drafts. Never sends autonomously." },
  { name: "Email provider", type: "Outreach", status: "Not connected", note: "Future human-approved sending only. Disabled in this POC." },
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bento-tile min-w-0 p-5">
      <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const icpProfiles = useIcpStore((s) => s.profiles);
  const leads = useLeadStore((s) => s.leads);
  const runs = useJobStore((s) => s.runs);
  const schedules = useJobStore((s) => s.schedules);

  const channels = useSettingsStore((s) => s.channels);
  const cadence = useSettingsStore((s) => s.followUpCadenceDays);
  const allowed = useSettingsStore((s) => s.allowedFollowUpChannels);
  const reminder = useSettingsStore((s) => s.reminderPreference);
  const maxFollowUps = useSettingsStore((s) => s.maxFollowUps);
  const setChannelEnabled = useSettingsStore((s) => s.setChannelEnabled);
  const setCadence = useSettingsStore((s) => s.setCadence);
  const toggleFollowUpChannel = useSettingsStore((s) => s.toggleFollowUpChannel);
  const setReminderPreference = useSettingsStore((s) => s.setReminderPreference);
  const setMaxFollowUps = useSettingsStore((s) => s.setMaxFollowUps);

  const [newDay, setNewDay] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  const providerStats = useMemo(() => {
    const stats = new Map<DiscoveryProvider, { runs: number; last?: string; leads: number }>();
    for (const run of runs) {
      for (const p of run.providers) {
        const cur = stats.get(p) ?? { runs: 0, leads: 0 };
        stats.set(p, {
          runs: cur.runs + 1,
          leads: cur.leads + run.added,
          last: !cur.last || run.startedAt > cur.last ? run.startedAt : cur.last,
        });
      }
    }
    return stats;
  }, [runs]);

  function addCadenceDay() {
    const n = Math.floor(Number(newDay));
    if (!Number.isFinite(n) || n < 1 || n > 365 || cadence.includes(n)) return;
    setCadence([...cadence, n].sort((a, b) => a - b));
    setNewDay("");
  }

  return (
    <div className="flex h-full min-w-0 flex-col gap-3 overflow-hidden">
      <PageHeader
        title="Settings"
        description="Outreach channels, follow-up rules and discovery providers. Mock adapters today, real services later."
      />

      <div className="scrollbar-none min-w-0 flex-1 space-y-3 overflow-y-auto overflow-x-hidden">
        <Section
          title="Outreach channels"
          description="Choose which channels you use for manual outreach. The platform never sends on any channel."
        >
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-3">
            {CHANNELS.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.id} className="flex items-start gap-3 rounded-xl border border-zinc-200 p-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-teal-100 bg-teal-50 text-teal-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-zinc-900">{c.label}</span>
                      {c.comingSoon && (
                        <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                          Coming soon
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-zinc-500">{c.note}</p>
                  </div>
                  <Switch
                    checked={channels[c.id].enabled}
                    onCheckedChange={(v) => setChannelEnabled(c.id, v)}
                    aria-label={`Enable ${c.label}`}
                  />
                </div>
              );
            })}
          </div>
        </Section>

        <Section
          title="Follow-up configuration"
          description="How follow-ups work across the platform: cadence, allowed channels and limits. Reminders are shown to you; nothing is sent."
        >
          <div className="@container min-w-0">
          <div className="grid min-w-0 gap-5 @2xl:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-medium text-zinc-600">Cadence (days after first contact)</div>
              <div className="flex flex-wrap items-center gap-2">
                {cadence.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800"
                  >
                    Day {d}
                    <button
                      type="button"
                      aria-label={`Remove day ${d}`}
                      className="cursor-pointer rounded-full p-0.5 hover:bg-teal-100"
                      onClick={() => setCadence(cadence.filter((x) => x !== d))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {cadence.length === 0 && <span className="text-xs text-zinc-400">No cadence set</span>}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  max={365}
                  placeholder="Add day"
                  value={newDay}
                  className="h-8 w-28"
                  onChange={(e) => setNewDay(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCadenceDay()}
                />
                <Button size="sm" variant="outline" onClick={addCadenceDay}>
                  <Plus className="h-3.5 w-3.5" /> Add
                </Button>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-zinc-600">Allowed follow-up channels</div>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {CHANNELS.map((c) => (
                  <label
                    key={c.id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-zinc-700"
                  >
                    <Checkbox
                      checked={allowed.includes(c.id)}
                      onCheckedChange={() => toggleFollowUpChannel(c.id)}
                      disabled={!channels[c.id].enabled}
                    />
                    <span className={channels[c.id].enabled ? "" : "text-zinc-400"}>{c.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-zinc-600">Reminders</div>
              <SelectMenu
                value={reminder}
                onChange={(v) => setReminderPreference(v as ReminderPreference)}
                className="max-w-[260px]"
                options={[
                  { value: "in_app", label: "In-app badge and highlights" },
                  { value: "daily_digest", label: "Daily digest (coming soon)" },
                  { value: "off", label: "Off" },
                ]}
              />
            </div>

            <div>
              <div className="mb-2 text-xs font-medium text-zinc-600">Maximum follow-ups per lead</div>
              <Input
                type="number"
                min={0}
                max={10}
                value={maxFollowUps}
                className="h-9 w-28"
                onChange={(e) => setMaxFollowUps(Math.floor(Number(e.target.value) || 0))}
              />
            </div>
          </div>
          </div>
        </Section>

        <Section
          title="Discovery providers"
          description="Sources the ICP Builder can pull candidates from. Every result lands in Lead Verification as pending."
        >
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,260px),1fr))] gap-3">
            {DISCOVERY_PROVIDERS.map((p) => {
              const stat = providerStats.get(p.id);
              return (
                <div key={p.id} className="flex min-w-0 flex-col rounded-xl border border-zinc-200 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-zinc-900">{p.label}</div>
                    <span className="shrink-0 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                      Mock adapter
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-500">{providerNotes[p.id]}</p>
                  <div className="mt-3 text-xs text-zinc-600">
                    {stat ? (
                      <>
                        {stat.runs} run{stat.runs === 1 ? "" : "s"} · {stat.leads} lead
                        {stat.leads === 1 ? "" : "s"} sent to Verification · last used {formatDate(stat.last!)}
                      </>
                    ) : (
                      "Not used yet"
                    )}
                  </div>
                  <Link
                    href="/icp"
                    className="mt-3 inline-flex text-sm font-medium text-teal-700 hover:text-teal-800"
                  >
                    {schedules.length > 0 ? "Manage schedules in ICP Builder" : "Schedule a discovery job"} →
                  </Link>
                </div>
              );
            })}
          </div>
        </Section>

        <Section title="Other integrations">
          <div className="divide-y divide-zinc-100">
            {integrations.map((item) => (
              <div key={item.name} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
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
        </Section>

        <Section title="Product rules">
          <ul className="space-y-2 text-sm text-zinc-600">
            <li>• The platform never sends emails or contacts anyone on its own.</li>
            <li>• Every discovery job, import and contact suggestion lands in a human review step.</li>
            <li>• AI may research and draft. Humans approve and send.</li>
            <li>• Quality and relevance beat raw lead volume.</li>
          </ul>
        </Section>

        <Section
          title="Sample data controls"
          description={`Everything persists in localStorage across refreshes. Reset restores the sample dataset (${leads.length} leads, ${icpProfiles.length} ICP profile${icpProfiles.length === 1 ? "" : "s"} currently).`}
        >
          <Button variant="outline" onClick={() => setConfirmReset(true)}>
            Reset sample data
          </Button>
        </Section>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset all sample data?"
        description="Leads, ICP profiles, discovery jobs, contacts and settings return to their seeded demo state. This cannot be undone."
        confirmLabel="Reset"
        destructive
        onConfirm={resetAllDemoData}
      />
    </div>
  );
}
