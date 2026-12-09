"use client";

import { ExternalLink, Globe, MapPin, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/shared/status-badge";
import { formatDate } from "@/lib/utils";
import type { Lead } from "@/types";

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M4.98 3.5C4.98 4.88 3.86 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8.5h4V23h-4V8.5zm7.5 0h3.84v1.98h.06c.53-1 1.84-2.06 3.78-2.06 4.04 0 4.79 2.66 4.79 6.12V23h-4v-6.62c0-1.58-.03-3.61-2.2-3.61-2.2 0-2.54 1.72-2.54 3.5V23h-4V8.5z" />
    </svg>
  );
}

export function LeadProfilePanel({ lead }: { lead: Lead }) {
  const { company, contact, source } = lead;

  return (
    <div className="scrollbar-thin h-full overflow-y-auto bg-[var(--background)]">
      <div className="border-b border-zinc-200 bg-white px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-xs font-medium uppercase tracking-[0.08em] text-teal-700">
              Company research
            </div>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-medium tracking-tight text-zinc-900">
              {company.name}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
              {company.description}
            </p>
          </div>
          <SourceBadge type={source.type} name={source.name} />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {company.website && (
            <Button variant="outline" size="sm" asChild>
              <a href={company.website} target="_blank" rel="noreferrer">
                <Globe className="h-3.5 w-3.5" /> Website
              </a>
            </Button>
          )}
          {company.linkedInUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={company.linkedInUrl} target="_blank" rel="noreferrer">
                <LinkedInIcon className="h-3.5 w-3.5" /> Company LinkedIn
              </a>
            </Button>
          )}
          {contact.linkedInUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={contact.linkedInUrl} target="_blank" rel="noreferrer">
                <LinkedInIcon className="h-3.5 w-3.5" /> Contact LinkedIn
              </a>
            </Button>
          )}
          {company.googleBusinessUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={company.googleBusinessUrl} target="_blank" rel="noreferrer">
                <ExternalLink className="h-3.5 w-3.5" /> Google Business
              </a>
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-4 p-5">
        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <MetaCard label="Industry" value={company.industry} />
          <MetaCard label="Niche" value={company.niche || "—"} />
          <MetaCard
            label="Location"
            value={`${company.location.city}${company.location.state ? `, ${company.location.state}` : ""}, ${company.location.country}`}
            icon={<MapPin className="h-3.5 w-3.5" />}
          />
          <MetaCard
            label="Company size"
            value={`${company.companySize}${company.employeeCount ? ` · ~${company.employeeCount} employees` : ""}`}
            icon={<Users className="h-3.5 w-3.5" />}
          />
          <MetaCard label="Revenue" value={company.annualRevenue || "Unavailable"} />
          <MetaCard label="Locations" value={String(company.locationCount || 1)} />
          <MetaCard label="Growth stage" value={company.growthStage.replace("_", " ")} />
          <MetaCard
            label="Google reviews"
            value={
              company.googleReviewCount
                ? `${company.googleReviewCount} · ${company.googleReviewRating}★`
                : "Not available"
            }
          />
          <MetaCard label="Discovered" value={formatDate(source.discoveredAt)} />
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-zinc-900">Key contact</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <MetaCard label="Name" value={contact.fullName} />
            <MetaCard label="Title" value={contact.jobTitle} />
            <MetaCard label="Department" value={contact.department || "—"} />
            <MetaCard label="Role" value={contact.decisionMakerRole || "—"} />
            <MetaCard label="Email" value={contact.email || "Not available"} />
            <MetaCard label="Source reference" value={source.name} />
          </div>
        </section>

        <section className="rounded-xl border border-zinc-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-zinc-900">Services & challenges</h3>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {company.servicesOffered.map((s) => (
              <span
                key={s}
                className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-700"
              >
                {s}
              </span>
            ))}
          </div>
          {(company.challenges || []).length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-zinc-600">
              {company.challenges!.map((c) => (
                <li key={c}>• {c}</li>
              ))}
            </ul>
          )}
        </section>

        {(company.websitePages || []).length > 0 && (
          <section className="rounded-xl border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-zinc-900">Relevant website pages</h3>
            <div className="mt-3 space-y-2">
              {company.websitePages!.map((page) => (
                <a
                  key={page.url}
                  href={page.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                >
                  <span>{page.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
                </a>
              ))}
            </div>
          </section>
        )}

        {(company.technologies || []).length > 0 && (
          <section className="rounded-xl border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-zinc-900">Technology signals</h3>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {company.technologies!.map((t) => (
                <span
                  key={t}
                  className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-700"
                >
                  {t}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function MetaCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-sm font-medium capitalize text-zinc-800">{value}</div>
    </div>
  );
}
