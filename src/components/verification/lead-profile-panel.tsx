"use client";

import { ExternalLink, Globe } from "lucide-react";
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

  const location = `${company.location.city}${
    company.location.state ? `, ${company.location.state}` : ""
  }, ${company.location.country}`;

  const companyFacts: { label: string; value: string }[] = [
    { label: "Industry", value: company.industry },
    { label: "Niche", value: company.niche || "—" },
    { label: "Location", value: location },
    {
      label: "Company size",
      value: `${company.companySize}${
        company.employeeCount ? ` · ~${company.employeeCount} employees` : ""
      }`,
    },
    { label: "Revenue", value: company.annualRevenue || "Unavailable" },
    { label: "Locations", value: String(company.locationCount || 1) },
    { label: "Growth stage", value: company.growthStage.replace("_", " ") },
    {
      label: "Google reviews",
      value: company.googleReviewCount
        ? `${company.googleReviewCount} · ${company.googleReviewRating}★`
        : "Not available",
    },
    { label: "Discovered", value: formatDate(source.discoveredAt) },
  ];

  const contactFacts: { label: string; value: string }[] = [
    { label: "Name", value: contact.fullName },
    { label: "Title", value: contact.jobTitle || "—" },
    { label: "Department", value: contact.department || "—" },
    { label: "Role", value: contact.decisionMakerRole || "—" },
    { label: "Email", value: contact.email || "Not available" },
    { label: "Source", value: source.name },
  ];

  return (
    <div className="space-y-3">
      <div className="bento-tile border-teal-200 bg-gradient-to-br from-teal-50 via-white to-white px-5 py-4 shadow-[inset_4px_0_0_0_#0f766e,var(--bento-shadow)]">
        <div className="flex flex-wrap items-start justify-between gap-3 pl-1">
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-[0.08em] text-teal-700">
              Company research
            </div>
            <h2 className="mt-1 font-[family-name:var(--font-display)] text-2xl font-medium tracking-tight text-teal-950">
              {company.name}
            </h2>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-zinc-600">
              {company.description}
            </p>
          </div>
          <SourceBadge type={source.type} name={source.name} />
        </div>

        <div className="mt-3 flex flex-wrap gap-2 pl-1">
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

      <div className="grid gap-3 lg:grid-cols-2">
        <ResearchCard title="Company snapshot">
          <ul className="columns-1 gap-x-6 space-y-1.5 text-sm sm:columns-2">
            {companyFacts.map((fact) => (
              <FactBullet key={fact.label} label={fact.label} value={fact.value} />
            ))}
          </ul>
        </ResearchCard>

        <ResearchCard title="Key contact">
          <ul className="space-y-1.5 text-sm">
            {contactFacts.map((fact) => (
              <FactBullet key={fact.label} label={fact.label} value={fact.value} />
            ))}
          </ul>
        </ResearchCard>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <ResearchCard title="Services & challenges">
          {company.servicesOffered.length > 0 && (
            <ul className="mb-3 space-y-1 text-sm text-zinc-700">
              {company.servicesOffered.map((s) => (
                <li key={s} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-teal-600" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          )}
          {(company.challenges || []).length > 0 && (
            <div>
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
                Challenges
              </div>
              <ul className="space-y-1 text-sm text-zinc-600">
                {company.challenges!.map((c) => (
                  <li key={c} className="flex gap-2">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-amber-500" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </ResearchCard>

        <ResearchCard title="Relevant website pages">
          {(company.websitePages || []).length > 0 ? (
            <ul className="space-y-1.5 text-sm">
              {company.websitePages!.map((page) => (
                <li key={page.url}>
                  <a
                    href={page.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex cursor-pointer items-center justify-between gap-2 py-0.5 text-zinc-700 hover:text-teal-700"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="mt-0.5 h-1 w-1 shrink-0 rounded-full bg-zinc-400 group-hover:bg-teal-600" />
                      <span className="truncate underline-offset-2 group-hover:underline">
                        {page.label}
                      </span>
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-zinc-400 group-hover:text-teal-600" />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">No website pages captured for this lead.</p>
          )}
        </ResearchCard>

        <ResearchCard title="Technology signals">
          {(company.technologies || []).length > 0 ? (
            <ul className="space-y-1 text-sm text-zinc-700">
              {company.technologies!.map((t) => (
                <li key={t} className="flex gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-violet-500" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-500">No technology signals captured.</p>
          )}
        </ResearchCard>
      </div>
    </div>
  );
}

function ResearchCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bento-tile p-4">
      <h3 className="mb-3 text-sm font-semibold text-zinc-900">{title}</h3>
      {children}
    </section>
  );
}

function FactBullet({ label, value }: { label: string; value: string }) {
  return (
    <li className="break-inside-avoid flex gap-2 text-zinc-700">
      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-zinc-400" />
      <span>
        <span className="text-zinc-500">{label}: </span>
        <span className="font-medium capitalize text-zinc-800">{value}</span>
      </span>
    </li>
  );
}
