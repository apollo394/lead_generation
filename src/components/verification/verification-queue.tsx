"use client";

import { useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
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
    <div className="flex h-full flex-col">
      <div className="p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-[0.08em] text-zinc-400">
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
        <SelectMenu
          value={statusFilter}
          onChange={onStatusFilterChange}
          size="sm"
          className="w-full"
          options={[
            { value: "queue", label: "Needs attention" },
            { value: "all", label: "All leads" },
            { value: "pending_verification", label: "Pending" },
            { value: "in_review", label: "Manual verification" },
            { value: "needs_more_information", label: "Needs info" },
            { value: "verified", label: "Verified" },
            { value: "rejected", label: "Rejected" },
          ]}
        />
      </div>

      <div className="scrollbar-thin flex-1 overflow-y-auto px-2 pb-2">
        {leads.length === 0 ? (
          <div className="p-6 text-center text-sm text-zinc-500">No leads in this queue.</div>
        ) : (
          <ul className="space-y-1.5">
            {leads.map((lead) => {
              const active = lead.id === selectedId;
              return (
                <li key={lead.id}>
                  <button
                    type="button"
                    ref={active ? activeItemRef : undefined}
                    onClick={() => onSelect(lead.id)}
                    className={cn(
                      "w-full rounded-xl px-3 py-3 text-left transition-colors",
                      active
                        ? "bg-teal-50 ring-1 ring-teal-200/80 shadow-[inset_3px_0_0_0_#0f766e]"
                        : "hover:bg-zinc-50"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-zinc-900">
                          {lead.company.name}
                        </div>
                        <div className="truncate text-xs text-zinc-500">
                          {lead.contact.fullName}
                        </div>
                        <div className="mt-1 truncate text-[11px] text-zinc-400">
                          {lead.company.location.city}, {lead.company.location.country}
                        </div>
                      </div>
                      <ScorePill score={lead.qualification.score} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1">
                      <VerificationBadge status={lead.verification.status} />
                      <QualificationBadge label={lead.qualification.label} />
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
