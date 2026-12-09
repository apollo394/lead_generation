"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare2,
  LayoutDashboard,
  Mail,
  Settings2,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLeadStore } from "@/store/lead-store";

const primaryNav = [
  {
    href: "/leads",
    label: "Qualified Leads",
    description: "Discover & qualify",
    icon: LayoutDashboard,
  },
  {
    href: "/verification",
    label: "Lead Verification",
    description: "Research & decide",
    icon: CheckSquare2,
  },
  {
    href: "/outreach",
    label: "Outreach Workspace",
    description: "Human-controlled outreach",
    icon: Mail,
  },
];

const secondaryNav = [
  {
    href: "/settings",
    label: "Settings & Integrations",
    icon: Settings2,
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const leads = useLeadStore((s) => s.leads);
  const pending = leads.filter((l) =>
    ["pending_verification", "in_review", "needs_more_information"].includes(
      l.verification.status
    )
  ).length;
  const ready = leads.filter(
    (l) =>
      l.verification.status === "verified" &&
      ["not_contacted", "draft_ready", "follow_up_required"].includes(l.outreachStatus)
  ).length;

  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col border-r border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 px-5 py-5">
        <Link href="/leads" className="group flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="text-[15px] font-semibold tracking-tight text-zinc-900">
              SimpliCreative
            </div>
            <div className="text-xs text-zinc-500">Lead Intelligence</div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-6 px-3 py-4">
        <div>
          <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
            Workflow
          </div>
          <ul className="space-y-1">
            {primaryNav.map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              const count =
                item.href === "/verification"
                  ? pending
                  : item.href === "/outreach"
                    ? ready
                    : undefined;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2.5 py-2.5 transition-colors",
                      active
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0 opacity-90" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{item.label}</div>
                      <div
                        className={cn(
                          "truncate text-[11px]",
                          active ? "text-zinc-300" : "text-zinc-400"
                        )}
                      >
                        {item.description}
                      </div>
                    </div>
                    {typeof count === "number" && count > 0 && (
                      <span
                        className={cn(
                          "rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                          active ? "bg-white/15 text-white" : "bg-zinc-100 text-zinc-600"
                        )}
                      >
                        {count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
            System
          </div>
          <ul className="space-y-1">
            {secondaryNav.map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm transition-colors",
                      active
                        ? "bg-zinc-100 font-medium text-zinc-900"
                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className="border-t border-zinc-200 p-4">
        <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
              AR
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-zinc-900">Alex Rivera</div>
              <div className="truncate text-xs text-zinc-500">SimpliCreative · Demo</div>
            </div>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
            Human-controlled outreach. AI researches and drafts — people decide and send.
          </p>
        </div>
      </div>
    </aside>
  );
}
