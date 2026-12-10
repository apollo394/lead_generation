import { Badge } from "@/components/ui/badge";
import {
  leadStatusLabels,
  outreachLabels,
  qualificationLabels,
  sourceTypeLabels,
  verificationLabels,
} from "@/lib/labels";
import { cn } from "@/lib/utils";
import type {
  LeadSourceType,
  LeadStatus,
  OutreachStatus,
  QualificationLabel,
  VerificationStatus,
} from "@/types";

export function QualificationBadge({ label }: { label: QualificationLabel }) {
  const meta = qualificationLabels[label];
  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-sm font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const meta = verificationLabels[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-sm font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  const meta = leadStatusLabels[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-sm font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function OutreachBadge({ status }: { status: OutreachStatus }) {
  const meta = outreachLabels[status];
  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-sm font-medium",
        meta.className
      )}
    >
      {meta.label}
    </span>
  );
}

export function SourceBadge({ type, name }: { type: LeadSourceType; name?: string }) {
  return <Badge className="text-sm">{name || sourceTypeLabels[type]}</Badge>;
}

export function ScorePill({ score }: { score: number }) {
  const tone =
    score >= 85
      ? "text-emerald-700 bg-emerald-50 border-emerald-200"
      : score >= 70
        ? "text-sky-700 bg-sky-50 border-sky-200"
        : score >= 55
          ? "text-amber-700 bg-amber-50 border-amber-200"
          : "text-zinc-600 bg-zinc-100 border-zinc-200";
  return (
    <span
      className={cn(
        "inline-flex min-w-11 justify-center rounded-md border px-2.5 py-0.5 text-sm font-semibold tabular-nums",
        tone
      )}
    >
      {score}
    </span>
  );
}
