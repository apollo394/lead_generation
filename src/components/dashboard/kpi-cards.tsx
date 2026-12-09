"use client";

import { CheckCircle2, ClipboardList, Radar, ShieldCheck, Send } from "lucide-react";
import type { DashboardKpis } from "@/types";

const items: {
  key: keyof DashboardKpis;
  label: string;
  hint: string;
  icon: typeof Radar;
}[] = [
  { key: "totalDiscovered", label: "Discovered", hint: "All sourced leads", icon: Radar },
  { key: "qualified", label: "Qualified", hint: "Score ≥ 70", icon: ShieldCheck },
  {
    key: "pendingVerification",
    label: "Pending verification",
    hint: "Awaiting human review",
    icon: ClipboardList,
  },
  { key: "verified", label: "Verified", hint: "Approved prospects", icon: CheckCircle2 },
  {
    key: "readyForOutreach",
    label: "Ready for outreach",
    hint: "Verified, not yet contacted",
    icon: Send,
  },
];

export function KpiCards({ kpis }: { kpis: DashboardKpis }) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.key}
            className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-zinc-500">{item.label}</div>
                <div className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                  {kpis[item.key]}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">{item.hint}</div>
              </div>
              <div className="rounded-lg bg-zinc-50 p-2 text-zinc-500">
                <Icon className="h-4 w-4" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
