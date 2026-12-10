"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare2,
  LayoutDashboard,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  Sparkles,
} from "lucide-react";
import { LoginDialog } from "@/components/layout/login-dialog";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import { useLeadStore } from "@/store/lead-store";
import { useUiStore } from "@/store/ui-store";

const primaryNav = [
  {
    href: "/leads",
    label: "Qualified Leads",
    description: "Discover & qualify",
    icon: LayoutDashboard,
    iconWrap: "bg-sky-50 text-sky-600 border-sky-100",
    iconWrapActive: "bg-sky-100 text-sky-700 border-sky-200 shadow-sm",
  },
  {
    href: "/verification",
    label: "Lead Verification",
    description: "Research & decide",
    icon: CheckSquare2,
    iconWrap: "bg-amber-50 text-amber-600 border-amber-100",
    iconWrapActive: "bg-amber-100 text-amber-700 border-amber-200 shadow-sm",
  },
  {
    href: "/outreach",
    label: "Outreach Workspace",
    description: "Human-controlled outreach",
    icon: Mail,
    iconWrap: "bg-teal-50 text-teal-700 border-teal-100",
    iconWrapActive: "bg-teal-100 text-teal-800 border-teal-200 shadow-sm",
  },
];

const secondaryNav = [
  {
    href: "/settings",
    label: "Settings & Integrations",
    icon: Settings2,
    iconWrap: "bg-violet-50 text-violet-600 border-violet-100",
    iconWrapActive: "bg-violet-100 text-violet-700 border-violet-200 shadow-sm",
  },
];

export function AppSidebar() {
  const pathname = usePathname();
  const leads = useLeadStore((s) => s.leads);
  const user = useAuthStore((s) => s.user);
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const [loginOpen, setLoginOpen] = useState(false);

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
    <aside
      className={cn(
        "bento-tile flex h-full shrink-0 flex-col transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-[248px]"
      )}
    >
      <div className={cn(collapsed ? "px-2 py-4" : "px-4 py-4")}>
        <div className={cn("flex items-center", collapsed ? "flex-col gap-3" : "justify-between gap-2")}>
          <Link
            href="/leads"
            className={cn(
              "group flex cursor-pointer items-center gap-3",
              collapsed && "justify-center"
            )}
            title="SimpliCreative"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-sm">
              <Sparkles className="h-5 w-5" />
            </div>
            {!collapsed && (
              <div>
                <div className="text-[15px] font-semibold tracking-tight text-zinc-900">
                  SimpliCreative
                </div>
                <div className="text-xs text-zinc-500">Lead Intelligence</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-800"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      <nav className={cn("flex-1 space-y-6 py-4", collapsed ? "px-2" : "px-3")}>
        <div>
          {!collapsed && (
            <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
              Workflow
            </div>
          )}
          <ul className="space-y-1.5">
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
                    title={item.label}
                    className={cn(
                      "flex cursor-pointer items-center rounded-xl border transition-colors",
                      collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-2.5 py-2.5",
                      active
                        ? "border-teal-200/80 bg-teal-50 text-teal-950 shadow-[inset_3px_0_0_0_#0f766e]"
                        : "border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                        active ? item.iconWrapActive : item.iconWrap
                      )}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </div>
                    {!collapsed && (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{item.label}</div>
                          <div
                            className={cn(
                              "truncate text-[11px]",
                              active ? "text-teal-700/70" : "text-zinc-400"
                            )}
                          >
                            {item.description}
                          </div>
                        </div>
                        {typeof count === "number" && count > 0 && (
                          <span
                            className={cn(
                              "rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                              active
                                ? "bg-teal-100 text-teal-800"
                                : "bg-zinc-100 text-zinc-600"
                            )}
                          >
                            {count}
                          </span>
                        )}
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          {!collapsed && (
            <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-zinc-400">
              System
            </div>
          )}
          <ul className="space-y-1.5">
            {secondaryNav.map((item) => {
              const active = pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={item.label}
                    className={cn(
                      "flex cursor-pointer items-center rounded-xl border transition-colors",
                      collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-2.5 py-2",
                      active
                        ? "border-teal-200/80 bg-teal-50 font-medium text-teal-950 shadow-[inset_3px_0_0_0_#0f766e]"
                        : "border-transparent text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                        active ? item.iconWrapActive : item.iconWrap
                      )}
                    >
                      <Icon className="h-5 w-5" strokeWidth={2} />
                    </div>
                    {!collapsed && <span className="text-sm">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      <div className={cn(collapsed ? "p-2" : "p-4")}>
        <button
          type="button"
          onClick={() => setLoginOpen(true)}
          className={cn(
            "flex w-full cursor-pointer items-center rounded-xl border border-zinc-200 bg-zinc-50 text-left transition-colors hover:bg-zinc-100",
            collapsed ? "justify-center p-2" : "gap-3 p-3"
          )}
          aria-label={user ? "Open account" : "Sign in"}
          title={user?.name || "Sign in"}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
            {user?.initials || "?"}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-zinc-900">
                {user?.name || "Sign in"}
              </div>
              <div className="truncate text-xs text-zinc-500">
                {user?.email || "SimpliCreative"}
              </div>
            </div>
          )}
        </button>
      </div>

      <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
    </aside>
  );
}
