import { buildLead, type Seed } from "@/mocks/leads";
import { domainOf, restamp } from "@/services/discovery/discovery-service";
import { parseCsv } from "@/services/import/csv";
import { withActivity } from "@/lib/lead-utils";
import { uid } from "@/lib/utils";
import type { CompanySize, ImportBatch, Lead } from "@/types";

export type ImportFieldId =
  | "company_name"
  | "website"
  | "industry"
  | "country"
  | "city"
  | "employees"
  | "contact_name"
  | "job_title"
  | "email"
  | "linkedin_url"
  | "phone";

export interface ImportField {
  id: ImportFieldId;
  label: string;
  required?: boolean;
  aliases: string[];
}

export const IMPORT_FIELDS: ImportField[] = [
  {
    id: "company_name",
    label: "Company name",
    required: true,
    aliases: [
      "company",
      "companyname",
      "organization",
      "organisation",
      "account",
      "business",
      "name",
    ],
  },
  {
    id: "website",
    label: "Website",
    aliases: ["website", "url", "domain", "site", "companywebsite", "web"],
  },
  {
    id: "industry",
    label: "Industry",
    aliases: ["industry", "sector", "vertical", "category"],
  },
  {
    id: "country",
    label: "Country",
    aliases: ["country", "nation", "countryregion"],
  },
  { id: "city", label: "City", aliases: ["city", "town", "location", "hq"] },
  {
    id: "employees",
    label: "Employees",
    aliases: [
      "employees",
      "employeecount",
      "headcount",
      "size",
      "companysize",
      "staff",
    ],
  },
  {
    id: "contact_name",
    label: "Contact name",
    aliases: [
      "contact",
      "contactname",
      "fullname",
      "person",
      "leadname",
      "owner",
    ],
  },
  {
    id: "job_title",
    label: "Job title",
    aliases: ["jobtitle", "title", "role", "position"],
  },
  {
    id: "email",
    label: "Email",
    aliases: ["email", "emailaddress", "mail", "workemail"],
  },
  {
    id: "linkedin_url",
    label: "LinkedIn URL",
    aliases: ["linkedin", "linkedinurl", "linkedinprofile", "profile"],
  },
  {
    id: "phone",
    label: "Phone",
    aliases: ["phone", "phonenumber", "mobile", "tel", "telephone"],
  },
];

/** Column index per field; -1 = not mapped. */
export type ColumnMapping = Record<ImportFieldId, number>;

export type RowStatus = "valid" | "warning" | "invalid" | "duplicate";

export interface ParsedFile {
  filename: string;
  headers: string[];
  rows: string[][];
}

export interface ValidatedRow {
  rowNumber: number;
  values: Record<ImportFieldId, string>;
  status: RowStatus;
  issues: string[];
}

export interface ValidationSummary {
  rows: ValidatedRow[];
  total: number;
  valid: number;
  warnings: number;
  invalid: number;
  duplicates: number;
}

export interface CommitOptions {
  filename: string;
  /** Skip rows flagged as duplicates (default true). Invalid rows are always skipped. */
  skipDuplicates?: boolean;
  /**
   * "pending" (default): leads wait in Lead Verification.
   * "qualified": the uploader states these leads are already verified, so they land in Qualified Leads.
   */
  mode?: "pending" | "qualified";
}

export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function autoMapColumns(headers: string[]): ColumnMapping {
  const mapping = Object.fromEntries(
    IMPORT_FIELDS.map((f) => [f.id, -1]),
  ) as ColumnMapping;
  const used = new Set<number>();
  const normalized = headers.map(normalize);

  // Pass 1: exact alias matches, in field order. Pass 2: loose "contains" matches.
  for (const pass of [0, 1]) {
    for (const field of IMPORT_FIELDS) {
      if (mapping[field.id] !== -1) continue;
      const idx = normalized.findIndex((h, i) => {
        if (used.has(i) || !h) return false;
        return pass === 0
          ? field.aliases.includes(h)
          : field.aliases.some((a) => a.length > 3 && h.includes(a));
      });
      if (idx !== -1) {
        mapping[field.id] = idx;
        used.add(idx);
      }
    }
  }
  return mapping;
}

function sizeForEmployees(n: number): CompanySize {
  if (n <= 10) return "1-10";
  if (n <= 50) return "11-50";
  if (n <= 200) return "51-200";
  if (n <= 500) return "201-500";
  if (n <= 1000) return "501-1000";
  return "1000+";
}

function parseEmployees(raw: string): number | undefined {
  const m = raw.replace(/,/g, "").match(/\d+/);
  return m ? Number(m[0]) : undefined;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const ImportService = {
  /** Reads a CSV file. Excel files are rejected with a friendly message (no heavy xlsx dependency). */
  async parse(file: File): Promise<ParsedFile> {
    const name = file.name;
    if (/\.xlsx?$/i.test(name)) {
      throw new Error(
        "Excel files are not supported in this POC. Export your sheet as CSV and upload again.",
      );
    }
    if (
      !/\.(csv|txt)$/i.test(name) &&
      file.type &&
      !file.type.includes("csv") &&
      !file.type.includes("text")
    ) {
      throw new Error("Please choose a .csv file.");
    }
    if (file.size > MAX_IMPORT_BYTES) {
      throw new Error(
        "That file is larger than 2 MB. Split it into smaller CSV files.",
      );
    }
    const text = await file.text();
    const all = parseCsv(text);
    if (all.length < 2) {
      throw new Error("The file needs a header row and at least one data row.");
    }
    const [headers, ...rows] = all;
    await delay(250);
    return { filename: name, headers: headers.map((h) => h.trim()), rows };
  },

  /** Validates mapped rows: required fields, email format, duplicates (in file + existing leads). */
  validate(
    parsed: ParsedFile,
    mapping: ColumnMapping,
    existing: Lead[],
  ): ValidationSummary {
    const seenNames = new Set(
      existing.map((l) => l.company.name.trim().toLowerCase()),
    );
    const seenDomains = new Set(
      existing.map((l) => domainOf(l.company.website)).filter(Boolean),
    );
    const seenEmails = new Set(
      existing
        .map((l) => l.contact.email?.toLowerCase())
        .filter((e): e is string => Boolean(e)),
    );

    const rows: ValidatedRow[] = parsed.rows.map((cells, i) => {
      const values = Object.fromEntries(
        IMPORT_FIELDS.map((f) => {
          const idx = mapping[f.id];
          return [f.id, idx >= 0 ? (cells[idx] ?? "").trim() : ""];
        }),
      ) as Record<ImportFieldId, string>;

      const errors: string[] = [];
      const warnings: string[] = [];
      let duplicate: string | null = null;

      if (!values.company_name) errors.push("Company name is required");
      if (values.email && !EMAIL_RE.test(values.email))
        errors.push("Invalid email address");
      if (
        values.website &&
        !/^(https?:\/\/)?[^\s/]+\.[^\s/]{2,}/i.test(values.website)
      ) {
        warnings.push("Website looks invalid");
      }
      if (!values.email && !values.linkedin_url) {
        warnings.push("No email or LinkedIn — you will need to find a contact");
      }

      if (errors.length === 0) {
        const name = values.company_name.toLowerCase();
        const domain = domainOf(values.website);
        const email = values.email.toLowerCase();
        if (seenNames.has(name)) duplicate = "Company already exists";
        else if (domain && seenDomains.has(domain))
          duplicate = "Website already exists";
        else if (email && seenEmails.has(email))
          duplicate = "Email already exists";
        // Register this row so later rows in the same file count as duplicates of it.
        seenNames.add(name);
        if (domain) seenDomains.add(domain);
        if (email) seenEmails.add(email);
      }

      const status: RowStatus =
        errors.length > 0
          ? "invalid"
          : duplicate
            ? "duplicate"
            : warnings.length > 0
              ? "warning"
              : "valid";
      return {
        rowNumber: i + 2, // +1 for header, +1 for 1-based
        values,
        status,
        issues: [...errors, ...(duplicate ? [duplicate] : []), ...warnings],
      };
    });

    return {
      rows,
      total: rows.length,
      valid: rows.filter((r) => r.status === "valid").length,
      warnings: rows.filter((r) => r.status === "warning").length,
      invalid: rows.filter((r) => r.status === "invalid").length,
      duplicates: rows.filter((r) => r.status === "duplicate").length,
    };
  },

  /** Builds leads (`pending_verification` by default, `verified` only for an explicit qualified upload; never contacted) plus an import batch record. */
  async commit(
    summary: ValidationSummary,
    options: CommitOptions,
  ): Promise<{ leads: Lead[]; batch: ImportBatch }> {
    const { filename, skipDuplicates = true, mode = "pending" } = options;
    const qualified = mode === "qualified";
    const batchId = uid("batch");
    const nowIso = new Date().toISOString();
    const importable = summary.rows.filter(
      (r) =>
        r.status === "valid" ||
        r.status === "warning" ||
        (!skipDuplicates && r.status === "duplicate"),
    );

    const leads = importable.map((row, i) => {
      const v = row.values;
      const [firstName = "", ...rest] = v.contact_name
        .split(/\s+/)
        .filter(Boolean);
      const lastName = rest.join(" ");
      const employees = parseEmployees(v.employees);
      const website = v.website
        ? /^https?:\/\//i.test(v.website)
          ? v.website
          : `https://${v.website}`
        : "";
      // Deterministic per-name jitter so imported rows are not all scored identically.
      const jitter = [...v.company_name].reduce(
        (n, ch) => (n + ch.charCodeAt(0)) % 9,
        0,
      );
      const score = Math.min(
        92,
        48 +
          (website ? 10 : 0) +
          (v.email ? 12 : 0) +
          (v.industry ? 6 : 0) +
          (v.job_title ? 6 : 0) +
          (employees ? 4 : 0) +
          jitter,
      );
      const seed: Seed = {
        company: v.company_name,
        description: `${v.industry || "Business"} organization${v.city ? ` based in ${v.city}` : ""}. Imported from ${filename}.`,
        website,
        industry: v.industry || "Unspecified",
        niche: v.industry || "General",
        city: v.city,
        state: "",
        country: v.country || "Unknown",
        size: employees ? sizeForEmployees(employees) : "11-50",
        employees: employees ?? 0,
        revenue: "",
        locations: 1,
        services: [],
        stage: "early_growth",
        challenges: [],
        tech: [],
        firstName: firstName || "Unknown",
        lastName: lastName || "contact",
        title: v.job_title,
        department: "",
        role: "",
        email: v.email,
        sourceType: "csv_upload",
        sourceName: "CSV Upload",
        score,
        verification: "pending_verification",
        outreach: "not_contacted",
        daysAgo: 0,
        overview: `${v.company_name} was imported from ${filename}. No enrichment has been run yet.`,
        audience: "Not yet researched",
        model: "Not yet researched",
        marketingOpp:
          "Run manual verification to assess marketing opportunity.",
        growthSignal: "No signals collected for imported rows.",
        social: "No public activity reviewed yet.",
        buying: "Not assessed.",
        starters: [],
      };
      const suffix = `imp_${batchId.slice(-6)}${i}`;
      const built = buildLead(seed, i, suffix);
      const hasName = Boolean(v.contact_name);
      const lead = restamp(built, nowIso, `Imported from ${filename}`);
      const base = {
        ...lead,
        status: qualified
          ? ("verified" as const)
          : ("pending_verification" as const),
        importBatchId: batchId,
        tags: qualified ? ["csv_upload", "pre_verified"] : ["csv_upload"],
        contact: {
          ...lead.contact,
          firstName: hasName ? firstName : "",
          lastName: hasName ? lastName : "",
          fullName: hasName ? v.contact_name : "No contact yet",
          linkedInUrl: v.linkedin_url || undefined,
          phone: v.phone || undefined,
          jobTitle: v.job_title,
        },
        source: { ...lead.source, name: "CSV Upload", referenceUrl: undefined },
        company: {
          ...lead.company,
          linkedInUrl: undefined,
          hasLinkedIn: false,
          employeeCount: employees,
        },
      } satisfies Lead;
      if (!qualified) return base;
      // The uploader confirms these were verified elsewhere; keep an audit trail of that decision.
      const approved: Lead = {
        ...base,
        verification: {
          ...base.verification,
          status: "verified",
          checklist: base.verification.checklist.map((c) => ({
            ...c,
            checked: true,
          })),
          notes: `Uploaded as already verified from ${filename}.`,
          reviewedAt: nowIso,
          reviewedBy: "Alex Rivera (pre-verified upload)",
        },
      };
      return withActivity(
        approved,
        "verified",
        `Imported as pre-verified from ${filename}`,
      );
    });

    await delay(400);
    const batch: ImportBatch = {
      id: batchId,
      filename,
      rowCount: summary.total,
      imported: leads.length,
      skipped: summary.total - leads.length,
      createdAt: nowIso,
    };
    return { leads, batch };
  },
};
