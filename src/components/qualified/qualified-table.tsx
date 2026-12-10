"use client";

import { useMemo, useState } from "react";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, Eye, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectMenu } from "@/components/ui/select-menu";
import { ScorePill } from "@/components/shared/status-badge";
import { cn, downloadCsv } from "@/lib/utils";
import type { ContactCandidate, Lead } from "@/types";

export interface QualifiedRow {
  lead: Lead;
  /** Already handed to Outreach (status contact_identified); the contact can still be changed. */
  inOutreach: boolean;
  contactsFound: number;
  primary?: ContactCandidate;
}

export function ContactStatusBadge({
  identified,
  inOutreach,
}: {
  identified: boolean;
  inOutreach?: boolean;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <span
        className={cn(
          "inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
          identified ? "bg-teal-50 text-teal-700" : "bg-amber-50 text-amber-800"
        )}
      >
        {identified ? "Contact identified" : "Needs contact"}
      </span>
      {inOutreach && (
        <span className="inline-flex whitespace-nowrap rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">
          In Outreach
        </span>
      )}
    </span>
  );
}

export function QualifiedTable({
  rows,
  selectedId,
  onSelect,
  onQuickView,
}: {
  rows: QualifiedRow[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onQuickView: (id: string) => void;
}) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "score", desc: true }]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [industry, setIndustry] = useState("all");

  const industries = useMemo(
    () => Array.from(new Set(rows.map((r) => r.lead.company.industry))).sort(),
    [rows]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (status === "needs" && r.primary) return false;
      if (status === "identified" && !r.primary) return false;
      if (industry !== "all" && r.lead.company.industry !== industry) return false;
      if (!q) return true;
      return (
        r.lead.company.name.toLowerCase().includes(q) ||
        r.lead.company.industry.toLowerCase().includes(q) ||
        (r.primary?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [rows, search, status, industry]);

  const columns = useMemo<ColumnDef<QualifiedRow>[]>(
    () => [
      {
        id: "company",
        header: "Company",
        accessorFn: (r) => r.lead.company.name,
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-zinc-900">{row.original.lead.company.name}</div>
            <div className="truncate text-xs text-zinc-500">{row.original.lead.company.industry}</div>
          </div>
        ),
      },
      {
        id: "score",
        header: "Score",
        accessorFn: (r) => r.lead.qualification.score,
        cell: ({ row }) => <ScorePill score={row.original.lead.qualification.score} />,
      },
      {
        id: "contacts",
        header: "Contacts",
        accessorFn: (r) => r.contactsFound,
        cell: ({ getValue }) => <span className="tabular-nums text-zinc-700">{String(getValue())}</span>,
      },
      {
        id: "primary",
        header: "Primary contact",
        accessorFn: (r) => r.primary?.name ?? "",
        cell: ({ row }) =>
          row.original.primary ? (
            <div className="min-w-0">
              <div className="truncate text-sm text-zinc-900">{row.original.primary.name}</div>
              <div className="truncate text-xs text-zinc-500">{row.original.primary.title}</div>
            </div>
          ) : (
            <span className="text-zinc-400">—</span>
          ),
      },
      {
        id: "status",
        header: "Status",
        accessorFn: (r) => (r.primary ? 1 : 0),
        cell: ({ row }) => (
          <ContactStatusBadge identified={Boolean(row.original.primary)} inOutreach={row.original.inOutreach} />
        ),
      },
      {
        id: "open",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`View ${row.original.lead.company.name} details`}
            title="View lead details"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView(row.original.lead.id);
            }}
          >
            <Eye className="h-4 w-4" />
          </Button>
        ),
      },
    ],
    [onQuickView]
  );

  // TanStack Table is known to be incompatible with React Compiler memoization; this component has no memoized children.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
    getRowId: (r) => r.lead.id,
  });

  function exportCsv() {
    downloadCsv(
      "simpli-qualified-leads.csv",
      filtered.map((r) => ({
        company: r.lead.company.name,
        industry: r.lead.company.industry,
        score: r.lead.qualification.score,
        contacts_found: r.contactsFound,
        primary_contact: r.primary?.name ?? "",
        primary_title: r.primary?.title ?? "",
        primary_email: r.primary?.email ?? "",
        status: r.primary ? "Contact identified" : "Needs contact",
      }))
    );
  }

  return (
    <div className="bento-tile min-w-0">
      <div className="border-b-2 border-teal-700! bg-teal-50 px-4 py-4">
        <h2 className="text-2xl font-bold tracking-tight text-teal-900">Qualified companies</h2>
        <p className="mt-0.5 text-sm text-zinc-600">
          Approved leads. Pick a company, then find and confirm the right person to contact.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-200 px-4 py-3">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <Input
            className="pl-8"
            placeholder="Search company, contact…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <SelectMenu
          value={status}
          onChange={setStatus}
          className="w-[170px]"
          options={[
            { value: "all", label: "All statuses" },
            { value: "needs", label: "Needs contact" },
            { value: "identified", label: "Contact identified" },
          ]}
        />
        <SelectMenu
          value={industry}
          onChange={setIndustry}
          className="w-[170px]"
          options={[{ value: "all", label: "All industries" }, ...industries.map((i) => ({ value: i, label: i }))]}
        />
        <Button variant="outline" size="sm" onClick={exportCsv} disabled={filtered.length === 0}>
          <Download className="h-3.5 w-3.5" /> CSV
        </Button>
      </div>

      <div className="scrollbar-thin overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-zinc-200 bg-zinc-50/80 text-xs uppercase tracking-wide text-zinc-500">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <th key={header.id} className="px-3 py-2.5 font-medium">
                      {header.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="flex cursor-pointer items-center gap-1 uppercase tracking-wide"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted === "asc" ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="h-3 w-3" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 text-zinc-300" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-zinc-500">
                  {rows.length === 0
                    ? "No qualified leads yet. Approve leads in Lead Verification to see them here."
                    : "No qualified leads match these filters."}
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => {
                const active = row.original.lead.id === selectedId;
                return (
                  <tr
                    key={row.id}
                    onClick={() => onSelect(row.original.lead.id)}
                    className={cn(
                      "cursor-pointer border-b border-zinc-100 transition-colors",
                      active ? "bg-teal-50/70" : "hover:bg-zinc-50/80"
                    )}
                  >
                    {row.getVisibleCells().map((cell, i) => (
                      <td
                        key={cell.id}
                        className={cn(
                          "max-w-[220px] px-3 py-2.5 align-middle",
                          i === 0 && active && "shadow-[inset_3px_0_0_0_#0f766e]"
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm text-zinc-500">
        <div>
          {filtered.length} lead{filtered.length === 1 ? "" : "s"} · page {table.getState().pagination.pageIndex + 1} of{" "}
          {table.getPageCount() || 1}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
