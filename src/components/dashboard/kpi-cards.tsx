"use client";

import { Radar, Send, ShieldCheck, UserCheck } from "lucide-react";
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
    key: "discovered",
    label: "Discovered",
    hint: "All sourced leads",
    icon: Radar,
    iconWrap: "bg-sky-50 border-sky-100",
    iconColor: "text-sky-600",
  },
  {
    key: "verified",
    label: "Verified / Qualified",
    hint: "Approved, needs a contact",
    icon: ShieldCheck,
    iconWrap: "bg-emerald-50 border-emerald-100",
    iconColor: "text-emerald-600",
  },
  {
    key: "contactsIdentified",
    label: "Contacts identified",
    hint: "Primary contact confirmed",
    icon: UserCheck,
    iconWrap: "bg-teal-50 border-teal-100",
    iconColor: "text-teal-700",
  },
  {
    key: "readyForOutreach",
    label: "Ready for outreach",
    hint: "Contact set, not yet contacted",
    icon: Send,
    iconWrap: "bg-indigo-50 border-indigo-100",
    iconColor: "text-indigo-600",
  },
];

export function KpiCards({ kpis }: { kpis: DashboardKpis }) {
  return (
    // Four cards keep the width of a five-column row and sit centred on wide screens.
    <div className="@container min-w-0">
      <div className="flex flex-wrap justify-center gap-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.key}
              className="bento-tile min-w-0 flex-1 basis-[200px] p-5 @min-[1048px]:w-[calc((100%-3rem)/5)] @min-[1048px]:flex-none @min-[1048px]:basis-auto"
            >
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div
                    className="text-sm font-medium leading-tight text-zinc-600 [overflow-wrap:anywhere]"
                    title={item.label}
                  >
                    {item.label}
                  </div>
                  <div className="mt-1.5 text-[clamp(1.5rem,2.2vw,1.875rem)] font-semibold leading-tight tracking-tight text-zinc-900 tabular-nums">
                    {kpis[item.key]}
                  </div>
                  <div
                    className="mt-1.5 text-xs leading-snug text-zinc-500"
                    title={item.hint}
                  >
                    {item.hint}
                  </div>
                </div>
                <div
                  className={cn(
                    "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border",
                    item.iconWrap,
                    item.iconColor,
                  )}
                >
                  <Icon className="h-6 w-6" strokeWidth={2} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
