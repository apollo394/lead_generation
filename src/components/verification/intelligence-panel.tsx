"use client";

import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import type { EvidenceItem, IntelligenceInsight, Lead } from "@/types";
import { cn, formatDate } from "@/lib/utils";

const kindStyles = {
  observed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  inferred: "border-amber-200 bg-amber-50 text-amber-700",
  illustrative: "border-violet-200 bg-violet-50 text-violet-700",
};

const categoryOrder = [
  "business_overview",
  "marketing_opportunity",
  "growth_signal",
  "social_activity",
  "buying_signal",
  "conversation_starter",
] as const;

const categoryTitles: Record<(typeof categoryOrder)[number], string> = {
  business_overview: "Business overview",
  marketing_opportunity: "Marketing & opportunity",
  growth_signal: "Growth signals",
  social_activity: "Social & public activity",
  buying_signal: "Potential buying signals",
  conversation_starter: "Conversation starters",
};

export function IntelligencePanel({ lead }: { lead: Lead }) {
  const { intelligence } = lead;
  const evidenceById = Object.fromEntries(intelligence.evidence.map((e) => [e.id, e]));

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
        {intelligence.isMock
          ? "Illustrative intelligence for POC. Observed evidence, inferred opportunities, and sample insights are labeled separately."
          : "Intelligence distinguishes observed evidence from inferred opportunities."}
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-3">
        <div className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Overview</div>
        <p className="mt-2 text-sm leading-relaxed text-zinc-700">{intelligence.overview}</p>
        {intelligence.targetAudience && (
          <p className="mt-2 text-xs text-zinc-500">
            <span className="font-medium text-zinc-700">Audience:</span> {intelligence.targetAudience}
          </p>
        )}
        {intelligence.businessModel && (
          <p className="mt-1 text-xs text-zinc-500">
            <span className="font-medium text-zinc-700">Model:</span> {intelligence.businessModel}
          </p>
        )}
      </div>

      {categoryOrder.map((category) => {
        const insights = intelligence.insights.filter((i) => i.category === category);
        if (insights.length === 0) return null;
        return (
          <InsightGroup
            key={category}
            title={categoryTitles[category]}
            insights={insights}
            evidenceById={evidenceById}
            starters={category === "conversation_starter" ? intelligence.conversationStarters : undefined}
          />
        );
      })}
    </div>
  );
}

function InsightGroup({
  title,
  insights,
  evidenceById,
  starters,
}: {
  title: string;
  insights: IntelligenceInsight[];
  evidenceById: Record<string, EvidenceItem>;
  starters?: string[];
}) {
  const [open, setOpen] = useState(true);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-3 py-2.5 text-left"
      >
        <span className="text-sm font-semibold text-zinc-900">{title}</span>
        <ChevronDown className={cn("h-4 w-4 text-zinc-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-zinc-100 px-3 py-3">
          {insights.map((insight) => (
            <div key={insight.id} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <div className="text-sm font-medium text-zinc-800">{insight.title}</div>
                <span
                  className={cn(
                    "rounded-md border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                    kindStyles[insight.kind]
                  )}
                >
                  {insight.kind}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-zinc-600">{insight.summary}</p>
              <div className="space-y-1.5">
                {insight.evidenceIds.map((id) => {
                  const evidence = evidenceById[id];
                  if (!evidence) return null;
                  return <EvidenceCard key={id} evidence={evidence} />;
                })}
              </div>
            </div>
          ))}
          {starters && starters.length > 0 && (
            <ul className="space-y-1.5">
              {starters.map((starter) => (
                <li
                  key={starter}
                  className="rounded-lg border border-teal-100 bg-teal-50/60 px-3 py-2 text-sm text-teal-900"
                >
                  {starter}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function EvidenceCard({ evidence }: { evidence: EvidenceItem }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-xs font-medium text-zinc-800">{evidence.title}</div>
          <div className="mt-0.5 text-[11px] text-zinc-500">
            {evidence.sourceName}
            {evidence.date ? ` · ${formatDate(evidence.date)}` : ""}
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase",
            kindStyles[evidence.kind]
          )}
        >
          {evidence.kind}
        </span>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">{evidence.context}</p>
      {evidence.sourceUrl && (
        <a
          href={evidence.sourceUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700 hover:underline"
        >
          View source <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}
