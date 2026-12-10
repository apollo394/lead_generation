"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CheckSquare2,
  LayoutDashboard,
  Mail,
  PanelLeftClose,
  Settings2,
  Sparkles,
  Target,
  UserCheck,
} from "lucide-react";
import { LoginDialog } from "@/components/layout/login-dialog";
import { ProfileDialog } from "@/components/layout/profile-dialog";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/lib/use-media-query";
import { useAuthStore } from "@/store/auth-store";
import {
  isPendingVerification,
  isQualified,
  needsOutreachAction,
} from "@/lib/lead-utils";
import { useLeadStore } from "@/store/lead-store";
import { useUiStore } from "@/store/ui-store";

const primaryNav = [
  {
    href: "/dashboard",
    label: "Dashboard",
    description: "KPIs & trends",
    icon: LayoutDashboard,
    iconWrap: "bg-sky-50 text-sky-600 border-sky-100",
    iconWrapActive: "bg-sky-100 text-sky-700 border-sky-200 shadow-sm",
  },
  {
    href: "/icp",
    label: "ICP Builder",
    description: "Define & discover",
    icon: Target,
    iconWrap: "bg-indigo-50 text-indigo-600 border-indigo-100",
    iconWrapActive: "bg-indigo-100 text-indigo-700 border-indigo-200 shadow-sm",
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
    href: "/qualified",
    label: "Qualified Leads",
    description: "Find the right contact",
    icon: UserCheck,
    iconWrap: "bg-emerald-50 text-emerald-600 border-emerald-100",
    iconWrapActive:
      "bg-emerald-100 text-emerald-700 border-emerald-200 shadow-sm",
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
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const setSidebarCollapsed = useUiStore((s) => s.setSidebarCollapsed);
  const [loginOpen, setLoginOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  // Below 1024px the sidebar stays icon-only so page content keeps its width (no hover-expand).
  const narrow = useMediaQuery("(max-width: 1023px)");
  const collapsed = sidebarCollapsed || narrow;

  const counts: Record<string, number> = {
    "/verification": leads.filter(isPendingVerification).length,
    "/qualified": leads.filter(isQualified).length,
    "/outreach": leads.filter(needsOutreachAction).length,
  };

  return (
    <div
      className={cn(
        "h-full shrink-0 transition-[width] duration-200",
        collapsed ? "w-[76px]" : "w-[288px]",
      )}
      // Hovering a collapsed sidebar expands it; it stays open until the collapse button is clicked.
      onMouseEnter={() =>
        !narrow && sidebarCollapsed && setSidebarCollapsed(false)
      }
    >
      <aside className="bento-tile flex h-full w-full flex-col overflow-hidden border-teal-900! bg-teal-950! shadow-xl shadow-teal-950/25">
        <div className={cn(collapsed ? "px-2 py-4" : "px-4 py-4")}>
          <div
            className={cn(
              "flex items-center",
              collapsed ? "flex-col gap-3" : "justify-between gap-2",
            )}
          >
            <Link
              href="/dashboard"
              className={cn(
                "group flex cursor-pointer items-center gap-3",
                collapsed && "justify-center",
              )}
              title="SimpliCreative"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500 text-white shadow-sm">
                <Sparkles className="h-5 w-5" />
              </div>
              {!collapsed && (
                <div>
                  <div className="text-[15px] font-semibold tracking-tight text-white">
                    SimpliCreative
                  </div>
                  <div className="text-xs text-teal-200/70">
                    Lead Intelligence
                  </div>
                </div>
              )}
            </Link>
            {!collapsed && (
              <button
                type="button"
                onClick={toggleSidebar}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-white/15 text-teal-100/80 transition-colors hover:bg-white/10 hover:text-white"
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <nav
          className={cn("flex-1 space-y-6 py-4", collapsed ? "px-2" : "px-3")}
        >
          <div>
            {!collapsed && (
              <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-300/60">
                Workflow
              </div>
            )}
            <ul className="space-y-1.5">
              {primaryNav.map((item) => {
                const active = pathname.startsWith(item.href);
                const Icon = item.icon;
                const count = counts[item.href];
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      title={item.label}
                      className={cn(
                        "flex cursor-pointer items-center rounded-xl border transition-colors",
                        collapsed
                          ? "justify-center px-2 py-2.5"
                          : "gap-3 px-2.5 py-2.5",
                        active
                          ? "border-white/30! bg-white/15 text-white shadow-sm ring-1 ring-white/10"
                          : "border-white/10! text-teal-50/80 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                          active ? item.iconWrapActive : item.iconWrap,
                        )}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      </div>
                      {!collapsed && (
                        <>
                          <div className="min-w-0 flex-1">
                            <div className="whitespace-nowrap text-sm font-medium">
                              {item.label}
                            </div>
                            <div
                              className={cn(
                                "whitespace-nowrap text-[11px]",
                                active
                                  ? "text-teal-100/80"
                                  : "text-teal-200/50",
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
                                  ? "bg-white text-teal-900"
                                  : "bg-white/15 text-teal-50",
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
              <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-teal-300/60">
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
                        collapsed
                          ? "justify-center px-2 py-2.5"
                          : "gap-3 px-2.5 py-2",
                        active
                          ? "border-white/30! bg-white/15 font-medium text-white shadow-sm ring-1 ring-white/10"
                          : "border-white/10! text-teal-50/80 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                          active ? item.iconWrapActive : item.iconWrap,
                        )}
                      >
                        <Icon className="h-5 w-5" strokeWidth={2} />
                      </div>
                      {!collapsed && (
                        <span className="text-sm">{item.label}</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        <div className={cn(collapsed ? "p-2" : "p-3")}>
          <button
            type="button"
            onClick={() => (user ? setProfileOpen(true) : setLoginOpen(true))}
            className={cn(
              "flex w-full cursor-pointer items-center rounded-xl border border-white/15 bg-white/10 text-left transition-colors hover:bg-white/20",
              collapsed ? "justify-center p-2" : "gap-2.5 p-2.5",
            )}
            aria-label={user ? "Open profile" : "Sign in"}
            title={user?.name || "Sign in"}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-500 text-sm font-semibold text-white">
              {user?.initials || "?"}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">
                  {user?.name || "Sign in"}
                </div>
                <div className="break-all text-xs leading-snug text-teal-200/70">
                  {user?.email || "SimpliCreative"}
                </div>
              </div>
            )}
          </button>
        </div>

        <ProfileDialog
          open={profileOpen}
          onOpenChange={setProfileOpen}
          onEdit={() => setLoginOpen(true)}
        />
        <LoginDialog open={loginOpen} onOpenChange={setLoginOpen} />
      </aside>
    </div>
  );
}
