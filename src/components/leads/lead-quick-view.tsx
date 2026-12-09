"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  QualificationBadge,
  ScorePill,
  SourceBadge,
  VerificationBadge,
} from "@/components/shared/status-badge";
import type { Lead } from "@/types";

export function LeadQuickView({
  lead,
  open,
  onClose,
}: {
  lead: Lead | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!lead) return null;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{lead.company.name}</DialogTitle>
          <DialogDescription>
            {lead.contact.fullName} · {lead.contact.jobTitle}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <ScorePill score={lead.qualification.score} />
            <QualificationBadge label={lead.qualification.label} />
            <VerificationBadge status={lead.verification.status} />
            <SourceBadge type={lead.source.type} name={lead.source.name} />
          </div>

          <p className="text-sm leading-relaxed text-zinc-600">{lead.company.description}</p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <Info label="Industry" value={lead.company.industry} />
            <Info
              label="Location"
              value={`${lead.company.location.city}, ${lead.company.location.country}`}
            />
            <Info label="Size" value={lead.company.companySize} />
            <Info label="Revenue" value={lead.company.annualRevenue || "—"} />
          </div>

          <div>
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-400">
              Why qualified
            </div>
            <ul className="space-y-1 text-sm text-zinc-600">
              {lead.qualification.qualificationReasons.slice(0, 4).map((reason) => (
                <li key={reason}>• {reason}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2">
            {lead.company.website && (
              <Button variant="outline" size="sm" asChild>
                <a href={lead.company.website} target="_blank" rel="noreferrer">
                  Website <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            )}
            {lead.contact.linkedInUrl && (
              <Button variant="outline" size="sm" asChild>
                <a href={lead.contact.linkedInUrl} target="_blank" rel="noreferrer">
                  LinkedIn <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            )}
            <Button size="sm" asChild>
              <Link href={`/verification?lead=${lead.id}`}>Open verification</Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2">
      <div className="text-[11px] text-zinc-400">{label}</div>
      <div className="font-medium text-zinc-800">{value}</div>
    </div>
  );
}
