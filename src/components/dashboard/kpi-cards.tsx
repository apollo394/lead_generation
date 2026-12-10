"use client";

import { CheckCircle2, ClipboardList, Radar, ShieldCheck, Send } from "lucide-react";
import type { DashboardKpis } from "@/types";
import { cn } from "@/lib/utils";

const items: {
  key: keyof DashboardKpis;
  label: string;
  hint: string;
  icon: typeof Radar;
  iconWrap: string;
  iconColor: string;
}[] = [
  {
    key: "totalDiscovered",
    label: "Discovered",
    hint: "All sourced leads",
    icon: Radar,
    iconWrap: "bg-sky-50 border-sky-100",
    iconColor: "text-sky-600",
  },
  {
    key: "qualified",
    label: "Qualified",
    hint: "Score ≥ 70",
    icon: ShieldCheck,
    iconWrap: "bg-teal-50 border-teal-100",
    iconColor: "text-teal-700",
  },
  {
    key: "pendingVerification",
    label: "Pending verification",
    hint: "Awaiting human review",
    icon: ClipboardList,
    iconWrap: "bg-amber-50 border-amber-100",
    iconColor: "text-amber-600",
  },
  {
    key: "verified",
    label: "Verified",
    hint: "Approved prospects",
    icon: CheckCircle2,
    iconWrap: "bg-emerald-50 border-emerald-100",
    iconColor: "text-emerald-600",
  },
  {
    key: "readyForOutreach",
    label: "Ready for outreach",
    hint: "Verified, not yet contacted",
    icon: Send,
    iconWrap: "bg-indigo-50 border-indigo-100",
    iconColor: "text-indigo-600",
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
            className="bento-tile p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium text-zinc-600">{item.label}</div>
                <div className="mt-1.5 text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                  {kpis[item.key]}
                </div>
                <div className="mt-1.5 text-xs text-zinc-500">{item.hint}</div>
              </div>
              <div
                className={cn(
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border",
                  item.iconWrap,
                  item.iconColor
                )}
              >
                <Icon className="h-6 w-6" strokeWidth={2} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
