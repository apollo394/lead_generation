"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SelectMenu } from "@/components/ui/select-menu";
import { Switch } from "@/components/ui/switch";
import {
  autoMapColumns,
  IMPORT_FIELDS,
  ImportService,
  type ColumnMapping,
  type ParsedFile,
  type RowStatus,
  type ValidationSummary,
} from "@/services/import/import-service";
import { cn } from "@/lib/utils";
import { useContactStore } from "@/store/contact-store";
import { useJobStore } from "@/store/job-store";
import { useLeadStore } from "@/store/lead-store";
import { useToastStore } from "@/store/toast-store";
import { candidateFromLeadContact } from "@/services/contacts/contact-utils";
import type { ImportBatch } from "@/types";

type Step = "upload" | "map" | "review" | "done";
const STEP_LABELS: { id: Step; label: string }[] = [
  { id: "upload", label: "Upload" },
  { id: "map", label: "Map columns" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
];

const statusStyles: Record<RowStatus, string> = {
  valid: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-800",
  invalid: "bg-rose-50 text-rose-700",
  duplicate: "bg-zinc-100 text-zinc-600",
};
const statusLabels: Record<RowStatus, string> = {
  valid: "Valid",
  warning: "Warning",
  invalid: "Invalid",
  duplicate: "Duplicate",
};

const NOT_MAPPED = "-1";

/** Mounted only while open, so all wizard state resets on every open. */
export function UploadWizard({
  onClose,
  onImported,
  mode = "pending",
}: {
  onClose: () => void;
  onImported?: (batch: ImportBatch) => void;
  /** "qualified": leads are already verified and go straight to Qualified Leads. */
  mode?: "pending" | "qualified";
}) {
  const qualified = mode === "qualified";
  const addLeads = useLeadStore((s) => s.addLeads);
  const addCandidates = useContactStore((s) => s.addCandidates);
  const setPrimary = useContactStore((s) => s.setPrimary);
  const addBatch = useJobStore((s) => s.addBatch);
  const pushToast = useToastStore((s) => s.push);

  const [step, setStep] = useState<Step>("upload");
  const [parsed, setParsed] = useState<ParsedFile | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [batch, setBatch] = useState<ImportBatch | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const summary: ValidationSummary | null = useMemo(() => {
    if (!parsed || !mapping || step === "upload" || step === "map") return null;
    return ImportService.validate(
      parsed,
      mapping,
      useLeadStore.getState().leads,
    );
  }, [parsed, mapping, step]);

  const requiredMissing = mapping
    ? IMPORT_FIELDS.filter((f) => f.required && mapping[f.id] < 0)
    : [];

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const result = await ImportService.parse(file);
      setParsed(result);
      setMapping(autoMapColumns(result.headers));
      setStep("map");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that file.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function commit() {
    if (!summary || !parsed) return;
    setBusy(true);
    try {
      const { leads, batch: created } = await ImportService.commit(summary, {
        filename: parsed.filename,
        skipDuplicates,
        mode,
      });
      addLeads(leads);
      if (qualified) {
        // The file's contact is the confirmed primary when it is reachable (email, or LinkedIn-only).
        for (const lead of leads) {
          if (
            !lead.contact.fullName ||
            lead.contact.fullName === "No contact yet"
          )
            continue;
          const candidate = candidateFromLeadContact(
            lead,
            lead.contact,
            [],
            "csv",
          );
          addCandidates(lead.id, [
            {
              ...candidate,
              whyThisPerson: "Contact supplied in your uploaded file.",
            },
          ]);
          setPrimary(lead.id, candidate.id);
        }
      }
      addBatch(created);
      setBatch(created);
      setStep("done");
      onImported?.(created);
      pushToast({
        title: `${created.imported} lead${created.imported === 1 ? "" : "s"} imported`,
        description: qualified
          ? "Added to Qualified Leads as already verified. Nothing is contacted automatically."
          : "Added to Lead Verification as pending. Nothing is contacted automatically.",
        href: qualified ? "/qualified" : "/verification",
        hrefLabel: qualified
          ? "Open Qualified Leads"
          : "Review in Verification",
      });
    } catch {
      setError("The import failed. Nothing was added.");
    } finally {
      setBusy(false);
    }
  }

  const importCount = summary
    ? summary.valid +
      summary.warnings +
      (skipDuplicates ? 0 : summary.duplicates)
    : 0;
  const stepIndex = STEP_LABELS.findIndex((s) => s.id === step);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {qualified ? "Add qualified leads (CSV)" : "Upload leads (CSV)"}
          </DialogTitle>
          <DialogDescription>
            {qualified
              ? "Use this for leads you have already verified. They go straight to Qualified Leads, with the contact from your file set as the primary contact. Nothing is contacted automatically."
              : "Imported rows land in Lead Verification as pending. You review every lead before it moves on."}
          </DialogDescription>
        </DialogHeader>

        <ol className="mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
          {STEP_LABELS.map((s, i) => (
            <li key={s.id} className="flex items-center gap-2">
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold",
                  i <= stepIndex
                    ? "bg-teal-700 text-white"
                    : "bg-zinc-100 text-zinc-500",
                )}
              >
                {i + 1}
              </span>
              <span
                className={cn(
                  i === stepIndex
                    ? "font-medium text-zinc-900"
                    : "text-zinc-500",
                )}
              >
                {s.label}
              </span>
              {i < STEP_LABELS.length - 1 && (
                <span className="text-zinc-300">/</span>
              )}
            </li>
          ))}
        </ol>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {step === "upload" && (
          <div className="space-y-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void handleFile(e.dataTransfer.files?.[0]);
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors",
                dragging
                  ? "border-teal-500 bg-teal-50"
                  : "border-zinc-200 bg-zinc-50",
              )}
            >
              {busy ? (
                <Loader2 className="h-8 w-8 animate-spin text-teal-700" />
              ) : (
                <UploadCloud className="h-8 w-8 text-teal-700" />
              )}
              <div className="text-sm text-zinc-700">
                Drag a <span className="font-medium">.csv</span> file here, or
              </div>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,.txt,.xlsx,.xls,text/csv"
                className="sr-only"
                aria-label="Choose CSV file"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => inputRef.current?.click()}
              >
                <FileSpreadsheet className="h-4 w-4" /> Choose file
              </Button>
              <p className="text-xs text-zinc-500">
                Up to 2 MB. Excel files: export your sheet as CSV first.
              </p>
            </div>
            <a
              href={
                qualified ? "/sample-qualified-leads.csv" : "/sample-leads.csv"
              }
              download
              className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:text-teal-800"
            >
              <Download className="h-4 w-4" /> Download sample CSV
            </a>
          </div>
        )}

        {step === "map" && parsed && mapping && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-600">
              <span className="font-medium text-zinc-900">
                {parsed.filename}
              </span>{" "}
              · {parsed.rows.length} row
              {parsed.rows.length === 1 ? "" : "s"}. We matched columns by name;
              adjust anything that looks wrong.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {IMPORT_FIELDS.map((f) => (
                <div key={f.id}>
                  <div className="mb-1 text-xs font-medium text-zinc-600">
                    {f.label}
                    {f.required && (
                      <span className="ml-1 text-rose-600">*</span>
                    )}
                  </div>
                  <SelectMenu
                    value={String(mapping[f.id])}
                    onChange={(v) =>
                      setMapping({ ...mapping, [f.id]: Number(v) })
                    }
                    options={[
                      { value: NOT_MAPPED, label: "Not mapped" },
                      ...parsed.headers.map((h, i) => ({
                        value: String(i),
                        label: h || `Column ${i + 1}`,
                      })),
                    ]}
                  />
                </div>
              ))}
            </div>
            {requiredMissing.length > 0 && (
              <p className="text-sm text-rose-700">
                Map a column for:{" "}
                {requiredMissing.map((f) => f.label).join(", ")}.
              </p>
            )}
            <div className="flex justify-between gap-2">
              <Button variant="ghost" onClick={() => setStep("upload")}>
                Back
              </Button>
              <Button
                disabled={requiredMissing.length > 0}
                onClick={() => setStep("review")}
              >
                Preview import
              </Button>
            </div>
          </div>
        )}

        {step === "review" && summary && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2 text-xs">
              {(
                [
                  ["valid", summary.valid],
                  ["warning", summary.warnings],
                  ["invalid", summary.invalid],
                  ["duplicate", summary.duplicates],
                ] as [RowStatus, number][]
              ).map(([s, n]) => (
                <span
                  key={s}
                  className={cn(
                    "rounded-full px-2.5 py-1 font-medium",
                    statusStyles[s],
                  )}
                >
                  {n} {statusLabels[s].toLowerCase()}
                </span>
              ))}
            </div>
            <div className="scrollbar-thin max-h-72 overflow-auto rounded-lg border border-zinc-200">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="sticky top-0 bg-zinc-50 text-[11px] uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-3 py-2">Row</th>
                    <th className="px-3 py-2">Company</th>
                    <th className="px-3 py-2">Contact</th>
                    <th className="px-3 py-2">Email</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {summary.rows.slice(0, 20).map((r) => (
                    <tr key={r.rowNumber} className="align-top">
                      <td className="px-3 py-2 text-zinc-400 tabular-nums">
                        {r.rowNumber}
                      </td>
                      <td className="px-3 py-2 font-medium text-zinc-900">
                        {r.values.company_name || (
                          <span className="text-zinc-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-zinc-600">
                        {r.values.contact_name || "—"}
                      </td>
                      <td className="px-3 py-2 text-zinc-600">
                        {r.values.email || "—"}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 font-medium",
                            statusStyles[r.status],
                          )}
                        >
                          {statusLabels[r.status]}
                        </span>
                        {r.issues.length > 0 && (
                          <div className="mt-1 text-[11px] text-zinc-500">
                            {r.issues.join("; ")}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {summary.total > 20 && (
              <p className="text-xs text-zinc-500">
                Showing the first 20 of {summary.total} rows.
              </p>
            )}
            <label className="flex cursor-pointer items-center gap-3 text-sm text-zinc-700">
              <Switch
                checked={skipDuplicates}
                onCheckedChange={setSkipDuplicates}
                aria-label="Skip duplicates"
              />
              Skip duplicates (matching an existing company, website or email)
            </label>
            <p className="text-xs text-zinc-500">
              Invalid rows are always skipped.
            </p>
            <div className="flex justify-between gap-2">
              <Button variant="ghost" onClick={() => setStep("map")}>
                Back
              </Button>
              <Button
                disabled={busy || importCount === 0}
                onClick={() => void commit()}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Import {importCount} lead{importCount === 1 ? "" : "s"}
              </Button>
            </div>
          </div>
        )}

        {step === "done" && batch && (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-teal-700" />
            <div>
              <div className="text-base font-semibold text-zinc-900">
                {batch.imported} lead{batch.imported === 1 ? "" : "s"} imported
              </div>
              <p className="mt-1 text-sm text-zinc-600">
                {batch.skipped} row{batch.skipped === 1 ? "" : "s"} skipped.{" "}
                {qualified
                  ? "All imported leads are in Qualified Leads. Review the contact before moving a lead to Outreach."
                  : "All imported leads are pending verification."}
              </p>
            </div>
            <Button onClick={onClose}>
              {qualified ? "View qualified leads" : "Review in Verification"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
