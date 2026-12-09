"use client";

import { useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { QualificationBadge, ScorePill, VerificationBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";
import type { Lead } from "@/types";

export function VerificationQueue({
  leads,
  selectedId,
  onSelect,
  query,
  onQueryChange,
  statusFilter,
  onStatusFilterChange,
}: {
  leads: Lead[];
  selectedId?: string;
  onSelect: (id: string) => void;
  query: string;
  onQueryChange: (v: string) => void;
  statusFilter: string;
  onStatusFilterChange: (v: string) => void;
}) {
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!selectedId || !activeItemRef.current) return;
    activeItemRef.current.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
    });
  }, [selectedId, leads]);

  return (
    <div className="flex h-full flex-col border-r border-zinc-200 bg-white">
      <div className="border-b border-zinc-200 p-3">
        <div className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-zinc-400">
          Verification queue
        </div>
        <div className="relative mb-2">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-zinc-400" />
          <Input
            className="h-8 pl-8 text-xs"
            placeholder="Search queue…"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
          />
        </div>
        <select
          className="h-8 w-full rounded-md border border-zinc-200 bg-white px-2 text-xs"
          value={statusFilter}
          onChange={(e) => onStatusFilterChange(e.target.value)}
        >
          <option value="queue">Needs attention</option>
          <option value="all">All leads</option>
          <option value="pending_verification">Pending</option>
          <option value="in_review">In review</option>
          <option value="needs_more_information">Needs info</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {leads.length === 0 ? (
          <div className="p-6 text-center text-sm text-zinc-500">No leads in this queue.</div>
        ) : (
          <ul>
            {leads.map((lead) => {
              const active = lead.id === selectedId;
              return (
                <li key={lead.id}>
                  <button
                    type="button"
                    ref={active ? activeItemRef : undefined}
                    onClick={() => onSelect(lead.id)}
                    className={cn(
                      "w-full border-b border-zinc-100 px-3 py-3 text-left transition-colors",
                      active ? "bg-zinc-900 text-white" : "hover:bg-zinc-50"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div
                          className={cn(
                            "truncate text-sm font-medium",
                            active ? "text-white" : "text-zinc-900"
                          )}
                        >
                          {lead.company.name}
                        </div>
                        <div
                          className={cn(
                            "truncate text-xs",
                            active ? "text-zinc-300" : "text-zinc-500"
                          )}
                        >
                          {lead.contact.fullName}
                        </div>
                        <div
                          className={cn(
                            "mt-1 truncate text-[11px]",
                            active ? "text-zinc-400" : "text-zinc-400"
                          )}
                        >
                          {lead.company.location.city}, {lead.company.location.country}
                        </div>
                      </div>
                      <ScorePill score={lead.qualification.score} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <span className={active ? "opacity-90" : ""}>
                        <VerificationBadge status={lead.verification.status} />
                      </span>
                      {!active && <QualificationBadge label={lead.qualification.label} />}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
